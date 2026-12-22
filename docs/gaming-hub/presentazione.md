# Desco si racconta da solo: Inizio, primo accesso e guida (22/12/2026)

Richiesta di Sergio del 22/12/2026; decisione G33 in `docs/DECISIONI.md`. Chi non ha mai sentito parlare di Desco deve
capire in pochi secondi che cos'è, come si collega alla TV, come si gioca con il telefono, quali giochi ci sono e perché
provarlo. **Non ancora pubblicato: aspetta il sì di Sergio.**

## Che cosa mancava

- La testata diceva «I giochi di Natale» e il motto. Nessuna frase diceva che cos'è Desco.
- La TV compariva come immagine, senza dire che si collega e che il telefono fa da controller.
- «Come funziona» aveva tre disegni senza schermate vere, e la TV era il terzo passo.
- Nessuna sezione diceva perché Desco è diverso da un gioco sul telefono o da una console.
- La guida era una pagina di domande, senza problemi di connessione e senza figure.
- L'anteprima del link di desco.games mostrava otto giochi, non la TV con i telefoni.
- Sul telefono la barra in alto usciva dallo schermo di 15 px a 390 px e di 44 px a 360 px, dopo il quarto tondo.

## Il messaggio

| Pezzo | Testo |
|---|---|
| Titolo | La TV diventa il tavolo da gioco |
| Frase | Il telefono è il tuo controller. Ognuno gioca dal suo, in famiglia o con gli amici. |
| Che giochi | Giochi di Natale, di carte e da tavolo |
| Motto (in fondo) | Il tuo tavolo da gioco. |

La strada parte **dal telefono**, non dalla TV con il QR: molte TV non hanno un browser (Sergio, 22/12). Al passo due si
trasmette, oppure si apre desco.games/tv e si inquadra il QR.

## Perché Desco

Il confronto è con le due cose che le persone hanno già in casa. Solo fatti che si controllano nel prodotto:

| | Che cosa succede |
|---|---|
| Un gioco sul telefono | Ognuno guarda il suo schermo |
| Una console | Servono la console e un controller a testa |
| Desco | Tutti guardano la TV e giocano con i telefoni che hanno già |

Sotto ci sono sei motivi: quanti giochi, fino a quante persone, niente da installare, le carte private, il giro di prova,
chi è lontano. I numeri arrivano dal catalogo (`motivi()`), quindi non invecchiano. **Che cosa non diciamo**: «gratis» come
promessa, «unico», «il primo», confronti con prodotti per nome.

## L'ordine dell'Inizio

Per chi arriva la prima volta, nelle feste: testata, quattro giochi di Natale, «Come si gioca» in tre passi, gli altri
sette, «Perché Desco», Classici, Da tavolo, «Si gioca anche così» (senza TV; ognuno a casa sua), leghe, piè di pagina.
Fuori dalle feste i Classici prendono il posto dei primi giochi di Natale. Chi ha già giocato trova prima i suoi giochi; la
spiegazione scende in fondo e «Perché Desco» non c'è.

## Le immagini

- Le schermate sono **vere** e della stessa partita di Cucù con quattro persone (`public/racconto/`, circa 200 KB). Ogni
  telefono mostra la schermata di chi lo tiene: la nonna vede il suo 6 di coppe, Marco il suo 2.
- Le persone sono disegnate e viste di spalle, con lo stile delle locandine. Non ci sono fotografie: di persone vere che
  giocano a Desco non ne abbiamo, e finte non se ne fanno. Quando ci sarà una serata vera, con il permesso di chi c'è, si
  può aggiungere.
- La testata alterna due momenti: i telefoni inquadrano il QR della TV, poi si gioca. Con «riduci il movimento» si vede la
  partita.
- Come si rifanno: `npm run build && node tools/e2e/foto-racconto.mjs <cartella>` (circa due minuti), poi
  `node tools/e2e/foto-sito.mjs desco` per l'anteprima del link. **Si rifanno quando cambiano il tavolo, il foglio «Collega
  la TV», «Scegli il gioco» o il Cucù.**

## La guida

`#/come`, con l'indirizzo corto `desco.games/guida` (ci portano anche `/come-funziona` e `/come-si-gioca`). Sei capitoli: la TV,
gli altri, il gioco, il telefono, la partita, i problemi. Ogni capitolo ha il suo indirizzo (`#/come/tv` … `#/come/problemi`). Si
apre dal tondo «?» in alto, dal menu del computer, da «Leggi la guida» e dal piè di pagina. I nomi dei pulsanti fra «» sono
controllati da una prova: se un pulsante cambia nome, la prova lo dice.

## Dove sta

`apps/hub/src/racconto.js` (scene, passi, motivi), `guida.js`, `racconto.css`, `menu.js` (`eroe`, `menuInizio`, `menuCome`),
`titoli.js`, `pagine.js`. Prove: `test/hub/racconto.test.mjs`, `test/hub/catalogo.test.mjs`, `tools/e2e/sito.mjs` («chi non conosce
Desco»).

## Da fare e da verificare

- Mai vista da una persona che non conosce Desco: la prova giusta è farla guardare per dieci secondi e chiedere che cos'è.
- Non provata su telefoni veri, iPhone o tablet veri.
- La guida non si apre dal menu «⋯» del tavolo: oggi si esce o si apre un'altra scheda.
