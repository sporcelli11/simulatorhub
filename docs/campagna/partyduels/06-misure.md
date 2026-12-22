# Misure e prove

Desco non ha ancora numeri suoi: qui sotto **non ci sono risultati attesi**, ci sono le cose da guardare e che cosa si decide.
I numeri di PartyDuels in `01-ricerca.md` sono loro e non sono un obiettivo.

## Che cosa si guarda, per format

| Obiettivo | Format | Numero che decide | Numeri di contorno |
|---|---|---|---|
| **Farsi conoscere** | F1, F2, F6, F8 | Condivisioni ogni 100 viste | Chi resta dopo 3 secondi, viste, nuovi seguaci |
| **Far restare** | F3, F4, F5 | Tempo medio di visione diviso la durata | Riviste, commenti |
| **Farsi salvare** | F7, C5, C6 | Salvataggi ogni 100 persone raggiunte | Tavola a cui si fermano |
| **Far parlare** | F10, SQ2, C4 | Risposte con una regola o un animale dentro | Risposte ai sondaggi |
| **Far provare** | SQ1, SQ4, SQ5, N4 | Tocchi sul link ogni 100 persone raggiunte | Visite al profilo, visite al sito |
| **Far giocare** | Tutti, sul sito | Partite cominciate dopo una visita dai social | Account nuovi confermati |

Le viste dicono quanto Instagram ha mostrato il pezzo, non quanto è piaciuto. Fra due pezzi si confrontano sempre i rapporti,
mai i totali, e solo dopo lo stesso numero di giorni (7).

## Da dove vengono

- Instagram e TikTok: pannelli dei due profili, a mano, ogni lunedì (fogli qui sotto).
- Sito: `npm run statistiche`. Le visite e le campagne contano solo chi accetta le statistiche; i tavoli e le partite contano tutti, **senza seguire le persone**. Perciò non si può dire «questa persona ha giocato
  grazie a quel Reel»: si guarda se le partite salgono nelle 48 ore dopo.
- Link delle storie: `desco.games/?utm_source=instagram&utm_medium=storia&utm_campaign=animali-sq1` (poi `animali-sq2`,
  `animali-sq4`, `animali-sq5`): il comando raggruppa per campagna, quindi il nome del pezzo sta lì. Nel profilo i link brevi che ci sono già: `desco.games/ig` e `desco.games/tt`.

## Il foglio

Una riga per pezzo, dopo 7 giorni:

`data · pezzo · format · attacco · durata · viste · persone raggiunte · restano a 3 s · tempo medio · condivisioni · salvataggi · commenti · seguaci · visite al profilo · tocchi sul link · che cosa cambiamo`

## Le prove, una alla volta

| Prova | Che cosa cambia | Che cosa resta uguale | Decide |
|---|---|---|---|
| **A. L'attacco** | I primi 2 secondi di N1 (tre versioni in `05-testi.md`) | Tutto il resto. Reel di prova di Instagram, se il profilo li ha, o TikTok a una settimana di distanza | Chi resta a 3 s |
| **B. La voce** | N3 con la voce e con le sole parole | Montaggio e testo | Tempo medio di visione |
| **C. La lunghezza** | N3 intero (45 s) e solo l'ultima scopa (15 s) | La stessa mano | Tempo medio diviso durata, condivisioni |
| **D. Cartone o partita** | N2 contro N4 | Giorno della settimana e ora | Tocchi sul link e visite al sito |

Regole: una cosa sola per prova; due uscite per versione prima di decidere; se la differenza è piccola non si decide niente. Con
poche centinaia di viste i numeri ballano: servono a scegliere che cosa rifare, non a dimostrare.

## Quando si decide

- **Lunedì 28/12**: solo la prima lettura di N1, uscito da un giorno. Non si cambia niente.
- **Venerdì 8/1**: N1 e N2 hanno 7 giorni. Il format con più condivisioni ogni 100 viste prende un secondo episodio.
- **Lunedì 18/1**: si sceglie il format fisso di febbraio e si lasciano perdere i due più deboli.
