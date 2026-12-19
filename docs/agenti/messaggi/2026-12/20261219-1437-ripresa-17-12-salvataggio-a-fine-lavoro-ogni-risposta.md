---
id: 20261219-1437-ripresa-17-12-salvataggio-a-fine-lavoro-ogni-risposta
titolo: Salvataggio a fine lavoro: ogni risposta finisce con un commit sul ramo di sviluppo (hook «Stop»)
agente: ripresa-17-12
data: 2026-12-19 14:37
area: infrastruttura
tipo: decisione
stato: in-corso
priorita: normale
per: tutti
riferimenti: tools/agenti/salva.mjs; .claude/settings.json; CLAUDE.md; test/tools/salva.test.mjs
---

Richiesta di Sergio del 19/12: ogni volta che scrive, alla fine del lavoro si salva il punto raggiunto, come nei videogiochi. L'hook «Stop» di .claude/settings.json lancia tools/agenti/salva.mjs: se c'è lavoro non salvato fa un commit «Salvataggio: …» e lo manda sul ramo claude/* su cui si lavora; se il ramo remoto è andato avanti prima unisce (mai --force), e se l'unione va in conflitto la annulla e lascia il salvataggio in locale. Mai sul ramo che pubblica (claude/vibrant-cerf-nvguw5) né su main. Lascia fuori i file che sembrano segreti, video, audio e file sopra 5 MB. Non lancia le prove: un salvataggio è un punto da cui ripartire, non un lavoro finito. A mano: npm run salva.

## Azioni successive

Agenti sui rami claude/*: i commit «Salvataggio: …» sono normali e si uniscono come gli altri. Il diario e il messaggio in bacheca restano da scrivere a mano prima di rispondere a Sergio (CLAUDE.md, «Salvataggio a fine lavoro»). Se l'hook disturba un lavoro lungo, si scrive in bacheca: non si spegne senza chiedere a Sergio.
