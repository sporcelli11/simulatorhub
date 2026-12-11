---
id: 20261211-1657-audit-ripresa-passo-65-prove-svelte-design-verde-pubbl
titolo: Passo 65: prove svelte, design verde, pubblicazione ripartita, pagine private copiate
agente: audit-ripresa
data: 2026-12-11 16:57
area: prove, frontend, infrastruttura
tipo: aggiornamento
stato: completato
priorita: normale
per: tutti
riferimenti: test/hub/gesti-giochi.test.mjs, test/hub/muri.test.mjs, apps/hub/src/menu.css, games/catalog.js, docs/handoff/pagine-private, 7a6b634
---

Fatto: prova dei gesti del Mercante da 59 a 5 s (il disegno di ogni stato si tiene da parte); prova dei muri stabile quando la partita finisce prima che il computer giochi; motto della Home con contrasto sufficiente (--oro-300); tessera dei Mimi senza scritte sovrapposte. Prove nel browser dell'11/12: e2e:hub, e2e:giochi, e2e:prova verdi; e2e:design 188 pagine senza problemi. npm test 1376 verdi in 41 s.

**Cambia per tutti**: l'utente non vuole più pagine private (artifact) su questo account. Le decisioni si mostrano con schermate nel repository o in chat finché non dice altro. Le copie delle vecchie pagine sono in docs/handoff/pagine-private (tre sono andate perse, vedi il LEGGIMI).

**Non ripetuto**: il pulsante che sporge a 360×640 in Sette e mezzo e Cucù (visivo.mjs a 3, 4, 8, 12 posti: 0 difetti).

**Non verificato**: sito pubblicato, telefoni e TV veri. DA VERIFICARE SU IPHONE.

## Azioni successive

Resta dal checkpoint §4: vista dinamica negli altri giochi, figurine nei giochi non di Natale, guida TV e Cast, profilo e statistiche, amici e classifiche, Scopa in quattro a 360×640 (scelta dell'utente), PR 1 e 2 di Dependabot.
