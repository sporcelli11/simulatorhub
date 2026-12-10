# Audit visivo: che cosa si vede a occhio

Lettura del 10/12/2026 delle schermate fatte da `node tools/qa/visivo.mjs` (508 schermate, elenco automatico in
`docs/qa/audit-visivo.md`). Guardate a occhio: Briscola, Scopa, Burraco, Scala 40 e Mercante in rete, su telefono e
TV. Le altre sono passate solo dai controlli automatici. Tutto in Chromium simulato: **nessun telefono vero, nessuna
TV vera. DA VERIFICARE SU IPHONE.**

## Che cosa dicono i controlli automatici

- **182 difetti** su 508 schermate, tutti del tipo «carta fuori dallo schermo». Letti uno per uno:
  - Burraco sul telefono (124): le carte in mano sporgono dal bordo in basso. È voluto: l'indice si legge e la carta
    si tira su con il dito. Non è un difetto.
  - TV a fine partita (Cucù, Trentuno, Burraco): carte sotto la scena «Vince…». Non si vedono e non servono.
  - Scala 40 in sei: sul telefono le carte del riepilogo stanno in un foglio che scorre (va bene); **sulla TV una
    carta dei giochi in tavola esce in basso di 34 px. È un difetto vero.**
- **724 indizi** «due scritte si toccano». Quasi tutti sono un'icona accanto al suo nome, la pedina accanto al nome,
  la barra dei pulsanti fissa sopra il foglio che scorre, o la scena di fine partita sopra il tavolo della TV. Il
  controllo non distingue questi casi: per questo sono indizi e non difetti.
- Nessun errore della pagina, nessuno scorrimento di lato, nessun pulsante fuori dallo schermo.

## Difetti veri visti a occhio

| # | Dove | Che cosa | Gravità |
|---|---|---|---|
| 1 | Mercante in rete, telefono 360 | i nomi delle figure sono tagliati («La Tartar», «La Bicicle», «Il Panett») | media |
| 2 | Briscola in quattro, telefono | l'avversario di sinistra finisce dietro il mazzo, quello di destra tocca il bordo | alta |
| 3 | Briscola, 360×640 | la riga «4 carte / Briscola: spade» è tagliata | media |
| 4 | Burraco, telefono | i giochi calati si ammucchiano: colonne che si coprono, pedine sopra le carte, niente che dica di chi sono | alta |
| 5 | Scala 40 in sei, telefono | la fila degli avversari esce a destra senza far capire che scorre; il titolo va su due righe | media |
| 6 | Scala 40 in sei, TV | i giochi in tavola escono in basso quando sono tanti | media |
| 7 | Computer (1366×768), tutti i giochi | è la schermata del telefono allargata: tanto vuoto, carte piccole | alta |
| 8 | Tutti i giochi | il tavolo è una sfumatura verde con oggetti appoggiati sopra: non c'è un bordo, un centro, un posto per ognuno | alta |

I punti 2, 4, 5, 7 e 8 non si chiudono con un ritocco: sono il motivo del tavolo comune
(`docs/gaming-hub/redesign/11-tavolo-leggibile.md`), che è il prossimo lavoro. I punti 1, 3 e 6 si correggono lì,
gioco per gioco, e l'audit si rilancia dopo ogni gioco.

## Come si ripete

```sh
npm run build
node tools/qa/visivo.mjs --rapporto docs/qa/audit-visivo.md      # tutti i giochi, circa 9 minuti
node tools/qa/visivo.mjs --giochi briscola,scopa                 # solo alcuni
node tools/qa/visivo.mjs --solo-rapporto --rapporto docs/qa/audit-visivo.md   # rifà il rapporto senza rigiocare
```

Le schermate stanno in `tools/e2e/out/qa-<gioco>-<posti>-<momento>-<schermo>.png` e non si committano.

## Secondo giro · 10/12/2026 notte, dopo il tavolo comune (`a71ab93`)

`node tools/qa/visivo.mjs --rapporto docs/qa/audit-visivo.md`: 512 schermate, 139 segnalazioni (erano 182 su 508).
`npm run qa:partite -- --partite 300`: 5.100 partite su 5.100 sane.

Dei difetti veri del primo giro:

- **Chiusi dal tavolo comune**: posti e centro senza un disegno comune; fila dei posti della Scala 40 che usciva a
  destra; giochi del Burraco illeggibili sul telefono; nomi delle figure del Mercante tagliati; avversari di Scopa,
  Tressette e Briscola sparsi attorno al centro in tre e in quattro.
- **Aperti**: il computer è ancora un telefono allargato; Scala 40 in 6 sul telefono ha calate piccole e l'ultima riga
  si raggiunge scorrendo; Scopa a 360×640 con 6 o più carte in tavola scorre; «Manda una reazione» esce di lato
  nella barra della Scopa sul telefono; sulla TV, a fine smazzata, le carte restano sotto il foglio (segnalazione
  ripetuta, non si vede).
- **Nuovo, a volte**: Burraco a 360 px, carte in mano con meno di 28 px visibili (`hub-partita` B-2, un giro su tre).

Le schermate lette a occhio in questo giro: Scopa in 4, Burraco in 4, Scala 40 in 6 e Mercante in 3 sul telefono;
Scopa, Burraco e Tressette sulla TV; Briscola sul computer; Mercante in 8 sulla TV. Le altre le ha misurate solo lo
strumento. Niente su dispositivi veri. DA VERIFICARE SU IPHONE.
