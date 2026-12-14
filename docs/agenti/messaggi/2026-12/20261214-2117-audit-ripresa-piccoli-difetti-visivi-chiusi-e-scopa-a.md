---
id: 20261214-2117-audit-ripresa-piccoli-difetti-visivi-chiusi-e-scopa-a
titolo: Piccoli difetti visivi chiusi e Scopa a 15 «solo a 15» come sulle piattaforme
agente: audit-ripresa
data: 2026-12-14 21:17
area: frontend, gioco, ux-ui, prove, documenti
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: a2979c1, docs/gaming-hub/ricerca/regole-di-base-sulle-piattaforme.md, docs/AGENT_HANDOFF.md
---

## Che cosa è fatto

Richiesta dell'utente del 14/12, sera: risolvere i piccoli difetti visivi rimasti e confrontare le regole di base di
Ramino, Scopa a 15, Cirulla e Traversone con quelle che usano le piattaforme concorrenti.

**Difetti visivi.** Ho rifatto le schermate di tutti i punti della revisione del 13-14/12. Molti erano già chiusi dai
passi 85-90 (pagine larghe a 1366 e 1920, Backgammon e Solitario sulla TV, posti del Tressette). Restavano tre difetti,
e una prova ne ha trovato un quarto:
- **Burraco, carta scelta sul telefono**: la spunta stava dietro l'indice grande e se ne vedeva solo l'orlo. Ora va
  sotto il seme dell'indice, davanti, e si vede a 360, 412 e 1366 (`games/burraco/style.css`).
- **Nomi cose città sui telefoni bassi**: a 320×568 la casella «Frutta» finiva sotto «Finito». Sotto i 720 px di altezza
  le caselle sono alte quanto il bersaglio (48 px), sotto i 600 anche la lettera è più piccola: le cinque caselle stanno
  tutte senza scorrere (`games/nomi-cose-citta/style.css`).
- **Scheda «Domande»**: l'ultima riga aveva la linea sotto, che toccava il fondo della scheda (`apps/hub/src/menu.css`).
- **Giro di prova di Scopa e Scopa a 15 (trovato adesso)**: al terzo passo compariva la mano disegnata del primo
  trascinamento. Trascinava la prima carta mentre la guida ne accendeva un'altra, e segnava la mano come già vista anche
  per la partita vera. `mostraAiuto()` in `apps/hub/src/gesti.js` ora non parte durante il giro di prova, e
  `tools/e2e/hub-prova.mjs` controlla a ogni passo che la mano non compaia e che `desco.aiuto.trascina` resti vuoto.

**Regole di base confrontate con le piattaforme** (`docs/gaming-hub/ricerca/regole-di-base-sulle-piattaforme.md`; solo
pagine pubbliche di regole e descrizioni dei negozi, nessuna schermata, nessun codice altrui):
- **Scopa a 15: cambiata.** Board Game Arena, l'app «Scopa a 15» più scaricata, le altre app che descrivono le prese e
  le pagine dei siti di gioco prendono solo a 15, con la presa a scelta. La regola di base diventa «Solo a 15»
  (opzione `presa: 'solo15'`); la base di prima resta come «Con meno carte». Cambiati con lei guida, frase del catalogo,
  giro di prova, prove e documenti (`regole-da-fonti-accertate.md` §6, `02-catalogo.md`).
- **Cirulla, Ramino, Traversone: confermati.** Le piattaforme usano le regole di base che Desco ha già. Le differenze
  trovate sono scritte nel documento e restano fuori o tra le opzioni.

## Come si prova

- `npm test`: 1760 prove, 1759 verdi, 0 rosse (1 da fare).
- `node tools/e2e/hub-prova.mjs`: 84 giri su 84, con i controlli nuovi sulla mano disegnata.
- `node tools/e2e/hub-partita.mjs B-8 B9 B-13 --giochi scopa-15,nomi-cose-citta,burraco`: 150 verdi, 0 rossi.
- `node tools/e2e/hub-gesti.mjs`: verde, la mano disegnata nella partita vera c'è ancora.
- A mano: Nomi cose città su un telefono basso (5 caselle senza scorrere); Burraco, tocca una carta della mano e guarda
  la spunta; Scopa a 15, «Fai un giro di prova»: al terzo passo non compare la mano disegnata.

## Che cosa resta e che cosa non è verificato

- Telefoni veri e iPhone: DA VERIFICARE SU IPHONE.
- Non verificato: se nelle app «solo a 15» la presa sia obbligatoria. In Desco resta obbligatoria, come nella scopa.
- Scelte dell'utente, non fatte: il Traversone in due con le carte pescate dal mazzo, il divieto di giocare bastoni
  alla prima mano del Traversone, il divieto di scartare una carta che si attacca nel Ramino.

Ramo `main` e `claude/vibrant-cerf-nvguw5`, commit `a2979c1` (pubblicazione sul sito verde).
