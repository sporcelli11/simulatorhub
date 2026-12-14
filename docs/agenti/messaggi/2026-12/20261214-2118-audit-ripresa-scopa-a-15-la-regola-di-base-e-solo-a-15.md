---
id: 20261214-2118-audit-ripresa-scopa-a-15-la-regola-di-base-e-solo-a-15
titolo: Scopa a 15: la regola di base è «Solo a 15», con la presa a scelta
agente: audit-ripresa
data: 2026-12-14 21:18
area: gioco, documenti
tipo: decisione
stato: completato
priorita: normale
per: tutti
riferimenti: games/scopa-15/rules.js, docs/gaming-hub/ricerca/regole-di-base-sulle-piattaforme.md
---

## Decisione

Nella Scopa a 15 la regola di base (opzione `presa`) passa da `quindici` a `solo15`. La carta giocata prende solo le
carte che con lei fanno 15, e fra le prese possibili si sceglie. La carta uguale e la somma della scopa non prendono.

## Motivo

L'utente ha chiesto di tenere le regole di base scelte da Desco, salvo quando sul web e dai concorrenti se ne usano altre
di più. Per la Scopa a 15 è così: Board Game Arena, l'app «Scopa a 15» più scaricata, le altre app che descrivono le
prese e le pagine di regole dei siti di gioco prendono solo a 15. La regola di prima, con la presa che usa meno carte,
la scrive solo Wikipedia. Fonti e frasi nel documento `regole-di-base-sulle-piattaforme.md` §1.

## Per chi viene dopo

- Valori di `presa`, in quest'ordine: `solo15` (di base), `libera`, `quindici` (la base di prima, «Con meno carte»),
  `asso`, `undici`. Il computer (`games/scopa/bot.js`, `valoriScopa`) gestiva già `solo15`.
- Chi riprende partite salvate o prove con la regola vecchia deve passare `{ presa: 'quindici' }`.
- Cirulla, Ramino e Traversone sono stati confrontati allo stesso modo e restano come sono.
