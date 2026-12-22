# Ricerca: come comunica PartyDuels

Raccolta del 22/12/2026, ore 16:53-17:00 italiane, con Apify su contenuti pubblici. Costo: **0,57 $** (sei raccolte).

## Che cosa si è raccolto, e che cosa no

- **Il profilo ha 17 pubblicazioni in tutto** (26/10-22/12/2026: 16 Reel e un carosello), 4.898 persone lo seguono. Le ho
  prese tutte: l'obiettivo di 30-60 su quel profilo non si può raggiungere.
- Per avere confronti ho aggiunto 16 pubblicazioni dei loro due account TikTok e 38 risultati TikTok su giochi per
  serate e sfide, in tutto **71 pubblicazioni** (`ricerca/pubblicazioni.csv`). Fra le 38 ci sono anche risultati fuori tema: per i
  confronti ne valgono una quindicina.
- Ho guardato tutti e 16 i Reel, con un foglio di fotogrammi per ognuno (`ricerca/*.jpg`, solo per uso interno).
- **Mancano**: salvataggi e copertura (Instagram non li fa vedere), condivisioni per tutti i Reel tranne due, tempo di
  visione, eventuale spinta a pagamento. Il gioco non l'ho provato. Dei commenti ho tenuto solo il numero.
- I fogli di fotogrammi servono solo allo studio interno: non si condividono, non entrano nel repository né in una pagina con un link.
- Attori usati: `apify/instagram-scraper`, `apify/instagram-reel-scraper`, `clockworks/tiktok-scraper`.

## I numeri

| Reel (codice) | Data | Viste | Mi piace | Commenti | Interazioni ogni 100 viste | Durata |
|---|---|---|---|---|---|---|
| [De9dM4tOV0h](https://www.instagram.com/p/De9dM4tOV0h/) | 26/10 | 1.191.376 | 44.354 | 476 | 3,76 | 37 s |
| [DfiM4maRP8S](https://www.instagram.com/p/DfiM4maRP8S/) | 9/11 | 72.959 | 3.313 | 94 | 4,67 | 57 s |
| [DfsLdrbRY4J](https://www.instagram.com/p/DfsLdrbRY4J/) | 13/11 | 27.583 | 518 | 33 | 2,00 | 38 s |
| [DfCQm8OxRON](https://www.instagram.com/p/DfCQm8OxRON/) | 28/10 | 8.728 | 134 | 33 | 1,91 | 41 s |
| [Dfc_9nFxF7m](https://www.instagram.com/p/Dfc_9nFxF7m/) | 7/11 | 7.903 | 118 | 13 | 1,66 | 48 s |
| [DfHdqOJxLAP](https://www.instagram.com/p/DfHdqOJxLAP/) | 30/10 | 4.534 | 65 | 0 | 1,43 | 48 s |
| gli altri dieci | 29/10-22/12 | 1.637-4.005 | 14-57 | 0-9 | 0,52-2,20 | 35-53 s |

- **Un Reel solo fa l'89% delle viste.** La mediana è 3.750. È un caso, non una regola: non dice che la formula «funziona».
- Quel Reel è stato **condiviso 84.245 volte, 7,1 ogni 100 viste**; il secondo 4.732 (6,5 ogni 100). I due che si sono
  allargati sono quelli che la gente ha mandato a qualcuno. Le condivisioni degli altri non sono note.
- Gli stessi video su TikTok fanno fra 266 e 1.056 viste: il formato da solo non porta lontano.
- La sequenza di Natale (15-22/12) è la più debole: 1.637-3.202 viste. Cambiare vestito allo stesso video non basta.

## Che cosa fanno, davvero

**Tutti e 16 i Reel sono cartoni animati con una voce che spiega il gioco.** Nessuna persona ripresa, quasi mai la
schermata dell'app; il più visto non la mostra affatto.

| Quando | Che cosa succede |
|---|---|
| 0-3 s | Una provocazione detta e scritta: «Don't play this party game with your friends unless you're ready for a fight» |
| 3-8 s | Il nome del gioco e che cosa fa |
| 8-20 s | La meccanica con un elenco velocissimo di prove, un'immagine per parola |
| al 35-45% | Il rovesciamento: «But that's not the fun part». Tutti scommettono sugli altri |
| 20-32 s | Le conseguenze fra amici: alleanze, rancori, caos |
| ultimi 4 s | Il nome da cercare, o una domanda che fa pensare a una persona precisa |

Costanti: personaggi fissi con un nome (cinque pedine), un colore pieno per idea, parole che compaiono una alla volta in un posto
fisso con quella importante colorata, un cambio di immagine ogni 1-2 secondi, una voce sola.
Didascalie: una riga di superlativi e cinque hashtag, sempre quasi uguali («Most addictive Party Game of the Year!»).

## I confronti

| Video | Viste | Durata | Che cosa mostra |
|---|---|---|---|
| [Una creatrice](https://www.tiktok.com/@ariana.partylab/video/7580030744404217095) | 1.800.000 | 7 s | Una serata, una domanda |
| [quick.draw.app](https://www.tiktok.com/@quick.draw.app/video/7589385480777600278) | 646.800 | 8 s | Un duello intero con il telefono |
| [Una coppia](https://www.tiktok.com/@iraandkaung/video/7606536815897480466) | 583.200 | 39 s | Una coppia che gioca |
| [Una sfida a due](https://www.tiktok.com/@ludoviccretoni/video/7605298955789815072) | 158.700 | 15 s | Una sfida di destrezza dall'inizio alla fine |

Persone vere, o una partita intera in pochi secondi. È la stessa cosa che diceva la ricerca del 16/12: quando si vede solo la
piattaforma guardano in pochi.

## Che cosa portiamo a casa

1. **Spiegare a voce, facendo ridere.** Ai Reel di Desco mancava una voce che dicesse che cos'è: PartyDuels fa solo quello.
2. **Attori fissi.** Noi li abbiamo già nel prodotto: i 24 animali che ognuno sceglie sul telefono.
3. **La battuta deve far pensare a una persona vera** («mio zio»): è la spiegazione più probabile delle condivisioni.
4. **Ogni Reel la sua idea visiva.** Il cambio di vestito a Natale non li ha aiutati.
5. **Il nostro vantaggio**: loro non mostrano mai il gioco, noi possiamo far vedere la partita vera.

Che cosa **non** prendiamo: superlativi («il più coinvolgente dell'anno»), finti divieti («è stato vietato»), alcol,
penitenze e scommesse, frasi, voci, personaggi, immagini e montaggi loro.
