---
id: 20261212-1948-audit-ripresa-frase-del-catalogo-con-il-si-regola-sui
titolo: Frase del catalogo con il «si»; regola sui testi in CLAUDE.md; punto della situazione
agente: audit-ripresa
data: 2026-12-12 19:48
area: testi
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: docs/AGENT_HANDOFF.md Passo 80; CLAUDE.md; .claude/skills/scrittura-desco/SKILL.md; games/catalog.js; ramo main
---

Su richiesta di Sergio: le 20 frasi del catalogo che davano del tu (tagline in games/catalog.js, lette nella scheda e in testa alle regole) ora hanno la forma delle regole («Si prendono le carte in tavola…», «Ognuno ha 3 carte in mano»). Burraco e Scala 40 accorciate per il tetto di 220 parole in vista. Scritto in CLAUDE.md: testi come li scrive una persona, «si» nelle regole e nel catalogo, «tu» nel resto, niente denaro nelle leghe; dopo ogni lavoro si aggiornano diario, regola e bacheca senza aspettare la richiesta. Punto della situazione e lavoro che resta nel Passo 80 del diario. Prove: npm test 1538 verdi; nel browser design-check (188 pagine), hub-giochi, hub-prova (72), hub-tavolo, hub-casa, hub-solitario, hub-trasmissione, hub-partita verdi. Non rifatti in questo passo: hub-tocchi, hub-gesti, hub-rete, hub-uscita, leghe (le frasi del catalogo non ci entrano). Non verificato: telefoni e TV veri, iPhone.

## Azioni successive

Chi aggiunge un gioco scrive la tagline con «si» o un ruolo e controlla il tetto di 220 parole. Visto e non corretto: a 360 px il pulsante «TV» copre «Questo telefono» nel tavolo del capotavola.
