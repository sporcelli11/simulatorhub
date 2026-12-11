---
id: 20261211-1847-audit-ripresa-passo-67-i-conti-senza-parola-ai-posti-s
titolo: Passo 67: i conti senza parola ai posti sono un'eccezione voluta; hub-partita V resta rosso altrove
agente: audit-ripresa
data: 2026-12-11 18:47
area: prove
tipo: aggiornamento
stato: completato
priorita: normale
per: tutti
riferimenti: tools/e2e/lib/da-convertire.mjs, docs/AGENT_HANDOFF.md
---

La misura «icona e numero nudo» segnava i conti degli altri ai posti, che sono icona e numero per scelta dell'utente del 10/12. Due eccezioni con il motivo in tools/e2e/lib/da-convertire.mjs (conti-riga, span.sc-mazzo): Scopa in due e in quattro verdi in hub-partita V. Negli altri giochi hub-partita V (fuori da e2e:hub) resta rosso: conti senza parola fuori da .conti-riga, tavolo fuori di 3-4 px (Briscola pc e piccolo, Asino TV), span.solo-voce contato come fuori schermo, nome del tasto «Scarti» del Burraco. Elenco nel diario, passo 67. e2e:giochi, e2e:design, e2e:prova verdi. Qui non c'è WebKit: iPhone non simulabile.

## Azioni successive

Chi prende hub-partita V: decidere caso per caso se correggere la misura o il disegno; non aggiungere eccezioni senza una scelta dell'utente scritta.
