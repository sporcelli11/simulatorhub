# Il mazzo tradizionale · carte napoletane e carte francesi disegnate da zero

Lavoro del 4 dicembre 2026, ramo locale `lavoro/mazzo`. File: `apps/hub/src/cards.js` (interfaccia, invariata),
`apps/hub/src/carte-napoletane.js` (40 facce napoletane), `apps/hub/src/carte-francesi.js` (52 carte, 2 jolly e le
40 italiane con i semi francesi), `apps/hub/src/cards.css` (tutto il CSS delle carte, tolto da `hub.css`),
`test/hub/carte.test.mjs`. Fogli completi: `tools/e2e/out/foglio-napoletano.png`, `foglio-francese.png`,
`foglio-fr52.png`.

## 1. Che cosa cambia in breve

- **Napoletano**: cartoncino bianco caldo, bordo sottile, angoli tondi, **niente cornice rossa interna**, proporzione
  **1:1,7** come le carte vere. Semi, disposizioni dall'asso al sette e dodici figure intere seguono il modello
  tradizionale. Il numero nell'angolo, che la tradizione non ha, si vede solo dove serve (§4).
- **Francese**: indici classici negli angoli (lettera o numero e semino, ripetuti capovolti in basso), semi nella
  disposizione classica, J/Q/K a mezzo busto riflesso, due jolly a giullare. Serve il mazzo da 52 + jolly di burraco e
  scala 40 e la variante «francese» delle 40 carte italiane.
- **Moderno**: invariato.
- **Dorsi**: rombi a due colori, rosso per le carte italiane e blu per il mazzo da 52 (`backHTML({ deck: 'fr52' })`).
- **Tecnica**: ogni faccia è un `<symbol>` definito una volta sola nella pagina (`installCardSymbols()`); una carta è
  un elemento, un `<svg>` e un `<use>` (più lo `<span>` dell'indice nelle napoletane). Prima una carta napoletana
  costava in media 15 elementi (fino a 25), ora 4; una francese 17 (fino a 29), ora 3.

## 2. Analisi del riferimento

Riferimento studiato: la scansione di un mazzo napoletano a stampa (righe: denari, coppe, bastoni, spade; colonne:
1-7, fante, cavallo, re). L'abbiamo guardata per capire **che cosa c'è** su ogni carta, non per copiarne il tratto
(§5).

### 2.1 Proporzioni e supporto

- Sul foglio di 3507 × 2398 px le carte stanno su un passo di circa 351 × 600 px: **1:1,71**. Le carte napoletane in
  commercio misurano intorno ai 5 × 9 cm. Abbiamo scelto **1:1,7**.
- Fondo bianco, angoli tondi piccoli, nessuna cornice, **nessun numero negli angoli**: il valore si legge contando i
  semi o riconoscendo la figura.
- Le carte non sono a due teste: si guardano dritte.

### 2.2 Colori

Pochi colori pieni, quelli della stampa popolare, con un contorno nero:

- rosso vermiglio (bocche delle coppe, fianchi dei bastoni, nastri, calze);
- giallo (monete, foglie dei bastoni, guardie delle spade);
- verde scuro (corpo dei bastoni, fondi delle coppe, vesti);
- blu oltremare (lame delle spade, mantelli);
- color carne (volti e mani);
- marrone chiaro (i cavalli).

La nostra tavolozza è in testa a `carte-napoletane.js`: rosso `#D63C2F`, giallo `#F6D93A`, verde `#2E5B31`,
blu `#2D3E92`, carne `#F4CFA8`, cavallo `#D39A5E`, contorno `#1F1A16`, carta `#FFFDF6`.

### 2.3 Seme per seme, valore per valore

**Denari**

- Monete a **sole**: una stella a otto punte con un volto al centro, su un campo scuro.
- Il **due** ha due monete grandi a **rosa**.
- L'**asso** è un anello in alto con due uccelli affrontati sopra, e un cerchio vuoto in basso: lo spazio del vecchio
  bollo d'imposta.
- Il **quattro** ha uno **stemma** al centro; nella scansione è quello del produttore, con bandiere e scritte.
- Il **cinque** ha una moneta grande al centro.
- Il **tre** è in diagonale; il **sei** è 2 × 3; il **sette** è 2 × 3 più una moneta in alto al centro.

**Coppe**

- **Anfore** a due anse: bocca rossa, corpo giallo, fondo verde baccellato, piede rosso con un fiocco.
- L'**asso** è un'urna grande con il coperchio, fasce colorate e un mascherone.
- Il **due** ha due coppe larghe a calice.
- Il **tre** è in diagonale; il **cinque** ha una coppa al centro; il **sette** è come quello di denari.

**Bastoni**

- L'**asso** è un bastone curvo con foglie, ricci e un nastro rosso.
- Il **due** ha due bastoni lunghi dritti.
- Il **tre** ha tre bastoni a ventaglio con il **mascherone** in basso, il dettaglio più riconoscibile del seme.
- Dal **quattro** al **sette** ci sono bastoncini corti a goccia, metà rossi e metà verdi, con le foglie gialle:
  - il quattro li mette in diagonale;
  - il cinque e il sette ne aggiungono uno orizzontale al centro;
  - il sei li dispone 3 + 3.

**Spade**

- Lame blu dritte, guardia e pomo gialli.
- L'**asso** è una spada nel fodero, con una cintura verde che si avvolge.
- Il **due** e il **tre** hanno un **nastro rosso**: a U nel due, a M nel tre.
- Il **quattro** ha quattro spade incrociate a X con una **ghirlanda** al centro.
- Il **cinque** nella scansione ha una scenetta al centro.
- Il **sei** è 3 su e 3 giù; il **sette** è 3 + 1 orizzontale + 3.

**Figure**

- Sono intere, in piedi su una **base** colorata.
- **Fante**: un giovane con il seme alzato o in mano.
- **Cavallo**: un cavaliere su un cavallo di profilo, verso sinistra o verso destra.
- **Re**: corona e mantello lungo fino a terra, con il seme vicino alla testa o in mano.
- Ogni seme ha le sue tinte dominanti.

## 3. Che cosa seguiamo e che cosa adattiamo allo schermo

**Seguiamo**

- la proporzione, il fondo bianco e l'assenza di cornice;
- i semi nelle loro forme tradizionali e le disposizioni dall'asso al sette;
- i dettagli che fanno riconoscere il mazzo:
  - l'asso di denari ad anello con gli uccelli;
  - l'urna dell'asso di coppe;
  - il mascherone del tre di bastoni;
  - i nastri del due e del tre di spade;
  - la ghirlanda del quattro di spade;
  - la moneta grande del cinque di denari;
  - lo stemma del quattro di denari;
- le figure intere su una base, i tre tipi (fante, cavallo, re) e la tavolozza.

**Adattiamo, e perché**

- **Tratto piatto, senza tratteggio.** Il tratteggio dell'incisione a 40-60 px diventa rumore, sulla TV a tre metri
  sparisce, e costerebbe migliaia di tracciati.
  - Contorni più spessi e campiture piene si leggono bene sia sul telefono sia sulla TV.
- **Semi un poco più grandi** nelle carte dal quattro al sette. A 60 px di larghezza un seme piccolo non si conta.
- **Figure semplificate**: volto a pochi tratti, vesti a campiture, cavallo come una sola sagoma.
  - La posa e i colori del seme bastano a dire «re di coppe» anche da lontano.
- **Cinque di spade senza scenetta.** Al centro c'è una spada orizzontale, come nel sette.
  - La scenetta è un dettaglio di quel produttore.
  - A quella misura non si leggerebbe.
- **Stemma nostro** nel quattro di denari: uno scudo con una moneta a sole, una corona, l'alloro e un nastro bianco
  senza scritte. Nessuno stemma, bandiera o scritta di produttori, e nessun bollo.
- **Uccelli dell'asso di denari a modo nostro**: due aquilette gialle stilizzate.
- **Figure un poco ingrandite verso l'alto**, con i piedi fermi sulla base: sul telefono la figura riempie la carta.
- **Indice facoltativo** (§4).

## 4. Il numero nell'angolo: decisione e prove

Le napoletane tradizionali non hanno numeri. Sullo schermo, però, le carte spesso si vedono piccole o in parte
coperte. Abbiamo provato tre modi con le carte vere, nella build, in Chromium, a 360 × 640:

| Situazione | Senza numero | Con il numero |
|---|---|---|
| Tavolo affollato (scopa sul telefono, carte sovrapposte del 30 %) | La striscia visibile è ambigua: il 5 e il 7 di coppe hanno lo stesso bordo sinistro | Si legge subito |
| Sette e mezzo (carte sovrapposte nella mano del giocatore) | Come sopra | Si legge subito |
| Carte piccole (34-44 px: prese, «attacca a», ultima mano) | Figure e conteggi faticosi | Si legge |
| Mano piena (briscola 3 carte; tressette 10 carte a circa 61 px, non sovrapposte) | Si legge bene contando i semi e riconoscendo le figure | Il numero non aggiunge niente e copre un angolo del disegno |

**Proposta: «Dove serve» come impostazione di base.** Il numero compare solo:

- sulle carte piccole (`.mini-faccia`);
- sui tavoli fitti (contenitori con una classe `*-fitte`);
- nelle carte del sette e mezzo (`.sm-carte`);
- nelle pile del tressette (`.ts-pila`).

Nelle mani e sui tavoli larghi la carta resta come la tradizione.

**Interruttore.** La pagina «Il tuo mazzo» ha la voce «Numero nell'angolo», con tre scelte: «Dove serve», «Sempre»,
«Mai». Funziona così:

- è un attributo su `<html>`, `data-carte-indici="auto|si|no"`, che `cards.css` legge;
- `setIndici()` lo cambia e lo ricorda sul dispositivo, in `tavolata.indici`;
- per aggiungere un contesto basta una riga di CSS, senza toccare i giochi;
- l'attributo ha un nome diverso da `data-indici` dei pulsanti perché `main.js` cerca i pulsanti con
  `closest('[data-indici]')`, e `<html>` non deve corrispondere.

Il numero ha il colore del seme: giallo scuro per denari, rosso per coppe, verde per bastoni, blu per spade. Ha un
alone bianco, così resta leggibile sopra il disegno. Fante, cavallo e re portano 8, 9 e 10, come nei mazzi
napoletani moderni con gli indici.

## 5. Proprietà intellettuale

Segue `docs/gaming-hub/ricerca/proprieta-intellettuale.md` §3.

- **Tutto è disegnato da zero in SVG scritto a mano**: tracciati costruiti con coordinate pensate da noi, in
  `carte-napoletane.js` e `carte-francesi.js`. Il codice sorgente, con la sua storia in git, è la prova della
  creazione indipendente.
- **La scansione di riferimento è stata studiata, non ricalcata.** Non è stata incorporata nel repository né usata
  come livello sotto il disegno, e i suoi contorni non sono stati vettorializzati. Ci siamo serviti solo della sua
  struttura, cioè che cosa c'è su ogni carta e dove (§2.3), e della tavolozza per grandi linee.
- **Dal modello prendiamo**: semi, numero di semi per carta e loro disposizione, tipi di figura e pose tipiche, i
  dettagli tradizionali (§3). Sono patrimonio comune: il modello napoletano è ottocentesco o più antico.
- **Non prendiamo**:
  - stemmi, scritte, bandiere e marchi di produttori (lo stemma del quattro di denari è nostro);
  - il bollo;
  - la scenetta del cinque di spade;
  - i dorsi dei produttori (i nostri sono un motivo a rombi generico).
- **Francese**: asso di picche, jolly e dorso sono nostri. Il dorso non ricorda i dorsi a ciclisti o ad angeli dei
  mazzi americani.
- Nel repository non ci sono immagini di mazzi altrui. Gli screenshot di confronto stanno solo nella cartella di
  lavoro temporanea dell'agente.

## 6. Il mazzo francese

- **Indici**: lettera o numero in Bricolage Grotesque 800 (il carattere dei titoli dell'hub) con il semino sotto,
  ripetuti capovolti nell'angolo in basso a destra. Il «10» è un poco stretto.
- **Carte numerate**: la disposizione classica in due colonne con la colonna centrale per 3, 5, 7, 8, 9 e 10; i semi
  della metà bassa sono capovolti. L'asso ha un seme grande; quello di picche è più grande, con un rombo bianco.
- **Figure J/Q/K**:
  - sono a mezzo busto, riflesse attorno al centro e chiuse in una cornice sottile, con il semino;
  - attributi: il fante ha il berretto con la piuma e un'alabarda, la donna ha la corona e un fiore, il re ha la corona, la barba e
    la spada;
  - i colori delle vesti si scambiano tra i semi (rosso e blu): cuori e fiori da una parte, quadri e picche
    dall'altra.
- **Jolly**: un giullare con il berretto a punte e tre sonagli, e «JOLLY» in verticale negli angoli. `J1` è
  colorato (rosso e giallo), `J2` è in nero e grigio, così i due jolly si distinguono come nei mazzi veri.
- **Le 40 italiane con i semi francesi** (mazzo «francese» della pagina «Il tuo mazzo»):
  - denari diventano quadri, coppe cuori, bastoni fiori, spade picche;
  - fante, cavallo e re diventano J, Q e K, sulle stesse facce del mazzo da 52 (`aria-label`: «fante di quadri»…);
  - le carte da 1 a 7 hanno le facce del 52.
- **Proporzione 1:1,6** per il francese e per il moderno, come prima.

## 7. Prestazioni e interfaccia

**Pesi**

| | Prima (e39cab3) | Dopo |
|---|---|---|
| `cards.js` | 13 909 B (gzip 4 893) | 9 049 B (gzip 3 639) |
| `carte-napoletane.js` | non c'era | 31 541 B (gzip 11 654) |
| `carte-francesi.js` | non c'era | 8 204 B (gzip 3 585) |
| CSS delle carte | circa 4,9 KB in `hub.css` | `cards.css` 7 276 B (gzip 2 413) |
| bundle `hub-*.js` della build | 203 150 B (gzip 61 254) | 229 001 B (gzip 72 033): **+10,8 KB gzip** |
| bundle `hub-*.css` della build | 76 913 B (gzip 14 683) | 78 080 B (gzip 14 934) |

- I simboli si generano una volta, in `installCardSymbols()`: 118 `<symbol>`, circa 2000 elementi SVG, una stringa di
  circa 147 KB (14 KB con gzip) messa una sola volta nella pagina.
- Ogni carta poi costa 3-4 elementi.
- Niente immagini raster (il dorso è un SVG in un data URI nel CSS) e nessuna dipendenza.

**Interfaccia invariata**

- Funzioni: `cardHTML(id, { extra, attrs, tag, deck })`, `backHTML()`, `deckPickerHTML()`, `installCardSymbols()`,
  `currentDeck`, `setDeck`, `DECKS`.
- Identificativi delle carte (`D1`…`B10`, `H13#2`, `J1`…) e classi (`carta`, `dorso`, `mini`, `mini-faccia`,
  `scelta`, `figura`, `seme-X`, `rosso`) restano come prima.

**Aggiunte**

- `setIndici`, `currentIndici`, `INDICI`;
- `cardSymbolsSVG()`, per le prove;
- l'opzione `deck: 'fr52'` di `backHTML`, usata da burraco e scala 40;
- gli attributi `data-carte-mazzo` e `data-carte-indici` su `<html>`.

**Due ritocchi fuori da `cards.*`**

- `main.js`: il pulsante dell'interruttore (`[data-indici]`) e `import './cards.css'`;
- `games/burraco/ui.js` e `games/scala-40/ui.js`: dorsi `fr52`.

## 8. Che cosa resta da migliorare

- **Posti delle carte pensati per 1:1,6.** Alcuni posti vuoti e pile nei giochi e in `hub.css` presumono 1:1,6:
  `.bt-mazzo`, `.cu-carta-vuota`, `.rm-vuoto`, `.sm-carte`. Per ora li allunga `cards.css` solo quando il mazzo è
  napoletano. Quando `hub.css` sarà diviso, queste righe vanno nei CSS dei giochi.
- **Scopa sulla TV con 6 o più carte in tavola.** La fila va a capo (l'impaginazione «fitta» parte solo da 9 carte).
  Le due file escono dallo spazio centrale e coprono le scritte dei posti in alto e in basso.
  - Il calcolo dice che succedeva già con 1:1,6: due file di 294 px in circa 480 px liberi. Non l'abbiamo provato
    con il mazzo vecchio.
  - Con 1:1,7 l'ingombro cresce del 6 %.
  - Va corretto nel CSS della scopa: tavolo fitto prima, oppure `--cw` più piccolo.
- **Problemi trovati e non toccati, già presenti prima**: il tavolo della briscola sul telefono è affollato; le file
  della mano di burraco escono dallo schermo a 390 px.
- **Figure ancora semplici** rispetto all'originale inciso:
  - mani e volti sono schematici;
  - i cavalli sono tutti nella stessa posa (solo specchiati);
  - un secondo passaggio con un disegnatore darebbe più carattere.
- **Busti francesi**: la forma è la stessa per i quattro semi; cambiano i colori e i semini. I mazzi veri
  differenziano anche le pose (re di cuori con la spada dietro la testa, fanti di profilo).
- **Tre di bastoni e assi**: il mascherone e le foglie dell'asso di bastoni sono riconoscibili ma più poveri
  dell'originale.
- **Due versi**: le napoletane restano dritte come la tradizione. Se servisse girarle (carte capovolte in mano)
  non sono a due teste.
- **Indici in altri contesti**: se un gioco nuovo mostra carte coperte in parte senza una classe `*-fitte`, va
  aggiunta una riga in `cards.css`.

## 9. Criteri di verifica

**Fatto in questa sessione (L0 e L1)**

- `npm test`: **421 prove verdi**, tra cui `test/hub/carte.test.mjs` (4 prove). Le prove controllano che:
  - nessun simbolo abbia un id doppio;
  - ogni `<use>` punti a un simbolo che esiste;
  - non ci siano immagini raster;
  - ci siano tutte le 40 + 52 + 2 facce;
  - ogni carta di ogni mazzo abbia `data-card` e un nome leggibile e costi al massimo 4 elementi (8 il moderno);
  - i doppi `#2` e i jolly funzionino;
  - il dorso `fr52` esista;
  - l'interruttore degli indici accetti solo valori validi.
- `npm run e2e:giochi`: **11 giochi su 11** dal menu alla partita, con TV, telefoni e computer.
- Fogli completi rifatti dalla build con le funzioni vere (`tools/e2e/out/foglio-*.png`) e confrontati riga per riga
  con la scansione (stessa riga del riferimento sopra la nostra): ogni carta corrisponde per seme, numero,
  disposizione e tipo di figura.
- Contesti guardati in Chromium:
  - mani di briscola (3 carte), tressette (10) e burraco (13 carte a 360 × 640);
  - tavolo affollato della scopa sul telefono;
  - sette e mezzo con carte sovrapposte;
  - carte piccole e dorsi piccoli;
  - nei tre modi dell'indice;
  - TV a 1920 × 1080 di scopa, burraco, sette e mezzo e tressette;
  - pagina «Il tuo mazzo» con l'interruttore (prova del tocco: la scelta resta dopo il clic e il mazzo francese
    nasconde l'interruttore).

**Non verificato**

- Telefoni e TV veri (L2), in particolare i browser delle TV (Chromium 94-108) con `<use>` annidati: il CSS usa solo
  regole ammesse, ma la resa non è stata vista.
- Lettura a tre metri su una TV vera.
- **DA VERIFICARE SU IPHONE**: resa dei simboli SVG e degli indici in Safari.
- Giudizio di persone che giocano a carte (L5) sulla riconoscibilità delle figure.
