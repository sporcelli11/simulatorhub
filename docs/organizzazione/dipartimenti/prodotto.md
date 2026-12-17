# Prodotto, ingegneria e IT (PRD)

Scheda del dipartimento, scritta il 17/12/2026. Sottoagente: `.claude/agents/desco-prodotto.md`. Attività:
`docs/organizzazione/attivita/prodotto.json`. Consegne: `docs/organizzazione/consegne/prodotto/`.

## Responsabile

**Responsabile di prodotto.** Decide l'ordine dei lavori sul sito e sul server, tiene la roadmap
(`docs/gaming-hub/07-roadmap.md`) e risponde al coordinatore di ciò che è pubblicato. Non decide spese, dominio, piano
di Cloudflare né ciò che tocca la monetizzazione: quelle scelte sono di Sergio.

## Specialisti

| Ruolo | Competenze |
|---|---|
| Responsabile di prodotto | Priorità, roadmap, regole di prodotto di `CLAUDE.md`, raccolta e ordinamento delle segnalazioni, criteri di accettazione di ogni lavoro. |
| Architetto e sviluppatore del sito e del server | Pagine Vite di `apps/hub`, motori in `games/`, tavolo autorevole (`services/table`), Worker e Durable Object di Cloudflare (`services/signal`, `wrangler.jsonc`), Cast (`apps/hub/src/cast.js`), service worker. |
| Responsabile delle prove e della qualità | Prove automatiche (`npm test`), prove nel browser (`tools/e2e/`), partite simulate (`tools/qa/`), lista per i dispositivi veri (`docs/qa/prova-su-telefoni-e-tv.md`), livelli L0-L5 di `docs/VALIDAZIONE.md`. |
| Responsabile di infrastruttura, sicurezza e monitoraggio | Dominio e DNS, limiti e costi di Cloudflare, intestazioni di sicurezza (`apps/public/_headers`), limiti di frequenza, log, controllo che il sito risponda, procedura per i guasti e per tornare alla versione di prima. |

## Obiettivi

1. Il giorno del primo post (proposto il 20/12/2026) il sito risponde sul dominio nuovo, regge il traffico della
   campagna e non dice niente di falso sui dati delle persone.
2. La promessa della campagna funziona davvero: telefono per le carte, TV per il tavolo, anche con «Collega la TV».
3. Nelle due settimane dopo il lancio ogni guasto segnalato ha una risposta entro un giorno e i difetti che fermano
   una partita si correggono prima di ogni lavoro nuovo.

## Attività

- Lista di controllo tecnica del lancio: `consegne/prodotto/pronti-al-lancio.md`.
- Rischi del giorno del lancio con segnali e contromisure: `consegne/prodotto/rischi-tecnici.md`.
- Ordine dei lavori fino al lancio e nelle due settimane dopo: `consegne/prodotto/priorita.md`.
- Modifiche al sito e al server, sempre con prove verdi prima della pubblicazione.
- Prove su telefoni e TV veri insieme a Sergio, con gli esiti scritti in `docs/VALIDAZIONE.md`.

## Risultati attesi

- Dominio collegato, ricevitore Cast pubblicato, pagine vecchie fuori dal sito, testi sui dati corretti e collegati.
- Una procedura scritta per il giorno del lancio: chi guarda, che cosa guarda, che cosa fa se il sito non risponde.
- Un elenco ordinato delle segnalazioni delle persone, aggiornato ogni giorno nelle prime due settimane.

## Dipendenze

| Da chi | Che cosa serve a PRD | Che cosa dà PRD |
|---|---|---|
| LEG | Testo corretto del riassunto sui dati, indirizzi delle pagine di Iubenda, sì a ogni numero che si vuole contare, parere sul reindirizzamento e sui log | Inventario dei dati preso dal codice, elenco dei servizi esterni che il sito chiama |
| VIS | Immagine per l'anteprima dei link (1200 × 630), controllo dell'aspetto se cambia una schermata | Schermate vere del sito sul dominio nuovo |
| MKT | Elenco delle promesse della campagna, per controllare che ognuna sia vera sul sito | Che cosa è provato e che cosa no (iPhone, Chromecast), numeri aggregati dopo il lancio |
| SOC | Giorno e ora di ogni post, segnalazioni che arrivano dai canali | Stato del sito nel giorno del lancio, frase da pubblicare se c'è un guasto |
| Sergio | Dominio, piano di Cloudflare, console di Google Cast, pannello di Cloudflare, telefoni e TV veri | Proposte con pro e contro in forma visiva |

## Criteri di valutazione

- Nessuna pubblicazione con prove rosse; `main` e il ramo di produzione sempre allo stesso commit.
- Ogni voce «BLOCCANTE» di `pronti-al-lancio.md` chiusa con la sua prova, oppure rimandata da Sergio per iscritto.
- Nessuna frase «funziona» per ciò che è stato provato solo nel browser di sviluppo.
- Tempo fra una segnalazione che ferma una partita e la correzione pubblicata: meno di 48 ore.
- Nel giorno del lancio nessun limite di Cloudflare superato senza che qualcuno se ne sia accorto entro un'ora.
