---
id: 20261214-2015-audit-ripresa-posti-compatti-sul-telefono-i-conti-degl
titolo: Posti compatti sul telefono: i conti degli altri si aprono toccando un nome (G22)
agente: audit-ripresa
data: 2026-12-14 20:15
area: ux-ui, prodotto
tipo: decisione
stato: in-corso
priorita: importante
per: tutti
---

Decisione di Sergio del 14/12/2026 (G22 in docs/DECISIONI.md), presa guardando le schermate di oggi e di due proposte.

Sul telefono, e sul tavolo del computer di chi gioca (.tel), i posti degli altri mostrano la pedina, il nome e lo stato che cambia la mossa («Chiama», «Compagno», «Passo», «Busso», il mazziere, le carte in mano). Prese, punti, gettoni, vite, scope e traguardo si vedono toccando un nome qualsiasi: si aprono i conti di tutti i posti e si chiudono con un altro tocco. La scelta resta sul telefono (desco.posti), anche nelle partite dopo. La TV e il computer usato come tavolo mostrano sempre tutto.

Motivo: più spazio sul telefono (a 360×640 la fascia dei posti spingeva le carte giocate fuori dal tavolo) e una schermata più leggera; chi vuole i conti in primo piano li apre una volta e restano aperti.

Che cosa vuol dire per chi lavora sui giochi:
- i conti dei posti si disegnano con conta() di apps/hub/src/frasi.js (data-k="conta-<icona>"): la regola di apps/hub/src/partita.css li riconosce da soli se stanno in un posto con «posto» nella classe o in un .chi;
- un gioco con classi diverse aggiunge la sua regola (come la Dama, games/dama/style.css), nascondendo con clip e mai con display: none (il lettore di schermo legge i conti anche chiusi);
- un conto che è lo stato della mano (punti del Sette e mezzo, carte in mano, mucchio del Rubamazzo) resta in vista.
Regole complete: docs/gaming-hub/redesign/17-interfaccia-da-gioco.md §4.5; riga in CLAUDE.md («Come si aggiunge un gioco»).
