# Tavolata · identità e sistema visivo «la tovaglia e il panno»

Applicato in `apps/hub/src/hub.css` e `apps/hub/src/cards.js`. Sostituisce «il pavimento del palazzetto» del vecchio
concept sportivo (`docs/DESIGN.md`), di cui tiene solo il carattere dei testi e le regole di scrittura.
Riferimento esterno consultato: galleria MagpUI (carte che si girano e oscillano): se ne riprende il principio
«l'oggetto dell'interfaccia è l'oggetto del gioco», non il disegno.

## 1. Idea

Due superfici, come in casa: **la tovaglia** (dove si sceglie che cosa fare) e **il panno** (dove si gioca).
Tutto ciò che si tocca è una **carta**: bianca, bordo scuro, angoli tondi, un'ombra piena sotto. I giochi del catalogo
sono carte; i pannelli sono carte; le carte da gioco sono carte. Una cosa sola da ricordare: il ventaglio di quattro
carte con i quattro semi.

## 2. Colori (pochi, con un compito ciascuno)

| Nome | Valore | Compito |
|---|---|---|
| Tovaglia | `#FFC53D` | sfondo dell'hub fuori dalla partita |
| Tovaglia delle feste | `#C8362F` | lo stesso sfondo da dicembre all'Epifania |
| Panno | `#0E5A4F` (scuro `#0A463D`) | il tavolo: TV e telefono in partita |
| Carta | `#FDFDFB` | carte, pannelli, testo sul panno |
| Inchiostro | `#15202B` | testo, bordi, pulsante principale |
| Denari / Coppe / Spade / Bastoni | `#FFC53D` `#F0524B` `#3F7CF0` `#2FA66A` | solo semi e piccoli segnali (turno = denari) |

Mai più di una superficie colorata per schermata. I quattro colori dei semi non si usano come sfondi.

## 3. Caratteri

- **Bricolage Grotesque** (variabile, licenza OFL, ospitato nel sito): titoli, nomi dei giochi, numeri e lettere
  delle carte, codice del tavolo. Ha carattere senza essere infantile.
- **Atkinson Hyperlegible Next** (OFL): tutti i testi. Si legge da lontano e da chi vede poco.
- Scala: 17 px di base sul telefono; sulla TV la base segue la larghezza dello schermo (da 16 a 34 px).

## 4. Forme e composizione

Raggi: 10 px (campi), 18 px (carte del catalogo, righe), 28 px (pannelli), cerchio pieno (pulsanti). Bordo di 2 px
color inchiostro e ombra piena spostata in basso: gli oggetti sembrano appoggiati sul tavolo. Testi allineati a
sinistra; sul panno le cose stanno dove starebbero a un tavolo vero (tu in basso, gli altri attorno, il mazzo al
centro). Si gioca in senso antiorario, come in Italia: chi gioca dopo di te è alla tua destra.

## 5. Semi e carte

Quattro semi **disegnati da zero** (moneta a raggi, calice, spada corta, bastone nodoso), ispirati alla struttura dei
mazzi italiani ma senza ricalcare alcun mazzo in commercio (vedi `ricerca/proprieta-intellettuale.md`). Ogni carta ha
il valore nell'angolo (A, 2-7, F, C, R), il seme grande al centro e, per le figure, il nome scritto. Il dorso è un
intreccio giallo e rosso su inchiostro. Da fare: figure illustrate, mazzo francese, scelta del mazzo regionale.

## 6. Componenti

Pulsante (pieno, chiaro, grande) · collegamento sottolineato · campo · carta del catalogo (pronta / in arrivo) ·
scheda del gioco (finestra) · riga del giocatore con pallino e ruolo · pillola di scelta · carta da gioco (faccia,
dorso, mini) · mano · tavolo · avviso di rete e di errore · pannello di fine partita.

## 7. Movimento

Solo movimento che risponde a un'azione: la carta si alza quando la scegli, cala sul tavolo quando è giocata, la
carta del catalogo si inclina sotto il dito. Nessuna animazione di ingresso delle sezioni. Con «riduci movimento»
tutto è immediato.

## 8. Telefono e TV

Telefono: una colonna, la mano in basso a portata di pollice in un cassetto più scuro, il tavolo in piccolo sopra.
TV: niente da toccare, tutto più grande, margini generosi; il codice del tavolo è l'elemento più grande del salotto.
Il CSS evita le funzioni recenti perché i browser delle TV sono vecchi di anni (`ricerca/fattibilita-tecnica.md`).

## 9. Voce

Italiano di casa: «Siediti al tavolo», «Dai il via», «Tocca a te», «capotavola». Un pulsante dice che cosa succede.
Gli errori dicono che cosa fare. Mai «scommetti», «vinci premi», «lancia».
