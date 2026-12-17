---
id: 20261217-1120-ripresa-17-12-organizzazione-in-cinque-dipartimenti-ve
titolo: Organizzazione in cinque dipartimenti verso il lancio: schede, sottoagenti, attività e cruscotto
agente: ripresa-17-12
data: 2026-12-17 11:20
area: documenti, prodotto
tipo: decisione
stato: completato
priorita: importante
per: tutti
riferimenti: docs/organizzazione/LEGGIMI.md, docs/organizzazione/roadmap-lancio.md, tools/org/cruscotto.mjs
---

Sergio ha chiesto il 17/12 una struttura a più squadre per lanciare nei prossimi giorni. Ora ci sono cinque dipartimenti (Visual, Marketing, Social, Legale, Prodotto) e il coordinamento. Ognuno ha la scheda in docs/organizzazione/dipartimenti/, il sottoagente in .claude/agents/desco-<nome>.md, l'elenco delle attività in docs/organizzazione/attivita/<nome>.json e le consegne in docs/organizzazione/consegne/<nome>/. La bacheca resta il posto dove ci si parla; i file delle attività dicono stato, scadenza e dipendenze, e da lì nasce il cruscotto. Il primo giro è consegnato da tutti: 111 attività, di cui quelle che servono per lanciare sono quasi tutte ferme sulle scelte di Sergio (COORD-1…10). Indice unico della conoscenza in docs/organizzazione/conoscenza.md.

## Azioni successive

Chi lavora per un dipartimento legge la sua scheda e cambia lo stato delle sue attività nel file JSON; poi npm run org:controlla. Il calendario dei post del 15/12 in docs/campagna/contenuti.md è superato da consegne/social/piano-editoriale.md.
