# 17 · Interfaccia da gioco: meno testo, un carattere solo, un linguaggio unico

Richiesta di Sergio del 12/12/2026: «vedo ancora troppo testo, in tutta l'applicazione»; il carattere non convince
(lo zero con la barra); l'interfaccia deve sembrare quella di un gioco e non di un programma, uguale su ogni schermata.

Questo documento dice che cosa è stato trovato, che cosa è stato deciso e come si usa. Vale sopra `05-design-system.md`
e `09-pelle-sul-tavolo.md` dove dicono altro (carattere, pesi, note sotto i controlli). Il panno, l'oro, i pulsanti con
lo spessore, le icone al tratto e i tempi del movimento (`13-movimento-e-feedback.md`) restano quelli.

## 1. Che cosa è stato trovato

Misura: `node tools/qa/parole.mjs` apre 25 schermi su un telefono di 390 × 844 e conta le parole che si vedono
(non quelle per il lettore di schermo). Prima: versione pubblicata la mattina del 12/12 (commit `8b0f15d`).

| Problema | Dove | Che cosa si è fatto |
|---|---|---|
| Una frase sotto ogni scelta | regole del tavolo, menu «⋯», crea una lega | la frase va dietro una «i» (§4.1) |
| Scelte fatte di paragrafi | formato e punti della lega (la schermata mandata da Sergio) | tessere con disegno, nome e numeri (§4.3) |
| «Sì» e «No» come due pulsanti | suoni, reazioni sulla TV, vibrazione | interruttore con icona (§4.2) |
| Domande con la risposta sempre aperta | «Come funziona» | righe che si aprono al tocco |
| Descrizioni che ripetono il disegno | scelta del mazzo, livello del computer | il disegno basta: carte vere, tacche di forza (§4.4) |
| Dati scritti come frasi | scheda del gioco («2, 3 o 4 giocatori») | etichette corte («2-4», «20-30'») |
| Paragrafi di presentazione | schermate che spiegano le leghe, categorie | una riga per scheda, la nota dietro la «i» |
| Lo zero con la barra, due caratteri diversi | tutta l'app | un carattere solo (§2) |

Parole nel primo schermo, prima e dopo (le schermate non in elenco non sono cambiate):

| Schermo | Prima | Dopo |
|---|---:|---:|
| Che carte vedi (mazzo) | 71 | 20 |
| Come funziona | 103 | 51 |
| Regole del tavolo (foglio del capotavola) | 78 | 49 |
| Leghe | 50 | 28 |
| Menu «⋯» del tavolo | 45 | 29 |
| Categoria (Classici) | 54 | 33 |
| Leghe, le quattro schermate che spiegano | 59 · 55 · 61 · 51 | 39 · 35 · 36 · 32 |
| Livello del computer | 16 | 7 |
| Scheda del gioco | 45 | 38 |
| Il tuo cammino | 70 | 60 |
| Crea una lega (pagina intera) | 212 | 102 |
| **Tutti i 25 schermi** | **1846** | **1360** |

Nessuna informazione è stata tolta: ogni frase spostata si legge toccando la «i» accanto alla cosa che spiega, e il
lettore di schermo la legge allo stesso modo. Le regole dei giochi non sono state toccate.

## 2. Il carattere

### Che cosa si cercava

Personalità riconoscibile, niente aria da modello pronto; si legge sul telefono e dalla TV; **lo zero senza barra**;
0 e O, I, l e 1 che non si confondono; più pesi, per fare una gerarchia vera; licenza libera, file da servire da soli
(niente servizi esterni: la TV e la privacy lo chiedono).

### Alternative guardate

Provate sugli stessi testi di Desco («Che gioco?», «Via!», «0 O 1 l I · 2-4 · 15' · 108», una riga di regole), sul panno:

| Carattere | Che cosa dà | Perché no (o sì) |
|---|---|---|
| Lilita One + Atkinson Hyperlegible Next (prima) | titoli tondi, testi molto leggibili | Atkinson ha lo zero con la barra; Lilita ha un peso solo: niente gerarchia |
| Gabarito | geometrico, pieno, moderno | I e l uguali; meno carattere |
| Fredoka, Baloo 2 | tondi, da gioco per bambini | troppo infantili per Tressette e Burraco; Baloo ha righe alte difficili da allineare |
| Tilt Warp | titoli molto riconoscibili | un peso solo, come Lilita |
| Unbounded | forte, da videogioco | larghissimo: i titoli non entrano nel telefono |
| Rubik, Figtree, Onest, Outfit | puliti | i soliti caratteri delle interfacce generate: nessuna identità |
| Bricolage Grotesque | già in casa (indici delle carte) | resta alle carte: usarlo ovunque toglie la differenza tra carta e interfaccia |
| **Parkinsans** | pieno e un po' storto nei titoli, quieto nei testi; **0 pulito, I con le grazie, l con la coda, 1 con la bandiera**; pesi da 300 a 800 in un solo file | **scelto** |

Parkinsans (The Parkinsans Project Authors, `github.com/redstonedesign/parkinsans`; licenza SIL OFL 1.1 letta nel
pacchetto `@fontsource-variable/parkinsans` 5.3.1) ha lettere larghe e forme che non si confondono. In grande ha
carattere, in piccolo sta zitto. Un file variabile di 28 kB (più 17 kB per le lettere dell'Europa dell'est, scaricato
solo se servono) sostituisce i due caratteri di prima. Per quanto ricordo è nato per l'associazione inglese
Parkinson's UK: **da verificare** sulla scheda di Google Fonts prima di scriverlo altrove.

**Non verificato**: la resa sulla TV vera e su iPhone (L2, L4). Sui browser delle TV i caratteri variabili woff2 sono
supportati da Chromium 66: rientra.

### Il sistema

Un carattere solo, quattro pesi, i ruoli nei token (`apps/hub/src/tokens.css` §6):

| Ruolo | Token | Peso | Dove |
|---|---|---:|---|
| Titoli, pulsanti, nomi dei giochi | `--peso-titolo`, `--peso-display` | 800 | `h1-h3`, `.bt`, schede dei giochi, tessere |
| Numeri: punti, conti, codici | `--peso-numeri` | 700 | `.conta`, punteggi, codice del tavolo, etichette |
| Voce: nomi, valori scelti, etichette | `--peso-forte` | 600 | nomi al tavolo, righe di scelta, dati |
| Testo: regole, spiegazioni | `--peso-testo` | 400 | paragrafi, fumetti |

| Misura | Token | px sul telefono |
|---|---|---:|
| Titolo dello schermo | `--fs-titolo` | 31 |
| Titolo accanto a «indietro» | `--fs-titolo-piccolo` | 24 |
| Pulsante grande | `--fs-pulsante` | 21 |
| Nome del gioco | `--fs-nome-gioco` | 19 |
| Numero nella pillola | `--fs-conta` | 19 |
| Testo | `--fs-3` | 17 |
| Dati, etichette, fumetti | `--fs-2` | 15 |
| Didascalie (mai informazioni di gioco) | `--fs-1` | 13 |

Regole: mai un peso scritto a mano nel CSS (si usano i token); mai grassetto finto (`font-synthesis: none` resta);
dentro le carte l'indice resta in Bricolage Grotesque. Le misure dei titoli sono scese di un punto rispetto a Lilita
perché Parkinsans è più largo.

**La scatola del carattere.** Le facce si dichiarano in `apps/hub/src/carattere.css` e non con il foglio del
pacchetto. Parkinsans ha una scatola alta 1,40 volte il corpo (Lilita 1,14, misurate in Chromium): con le interlinee
strette delle schermate di gioco le righe vicine si toccavano e le tabelle della TV non entravano più (27 voci rosse
in `hub-partita`). `ascent-override: 94%`, `descent-override: 24%` e `line-gap-override: 0%` la portano a 1,18 e
mettono le maiuscole a metà altezza nei pulsanti. I tre descrittori ci sono da Chromium 87: rientrano nelle TV
(94-108). Safari, per quanto ne so, non li applica: **DA VERIFICARE SU IPHONE**. Dove l'interlinea è scritta nel CSS
(quasi ovunque) l'altezza delle righe non cambia; cambia solo dove è lasciata al carattere, e lì le righe restano più
alte senza perdere testo. Il numero della pillola resta a 19 px: sulla TV i punti non devono essere più
piccoli dei nomi.

## 3. Il linguaggio visivo (quello che non cambia e va rispettato)

- **Colori** (`tokens.css` §1-2): il panno verde è lo sfondo di ogni pagina; **l'oro è una cosa sola: l'azione
  principale, la scelta in uso, «tocca a te»**; il rosso solo per «Via!» ed «Entra»; i pannelli sono incassati nel
  panno (più scuri, mai più chiari); i fogli chiari (crema) solo per le scelte del capotavola. Nei componenti si usano
  i ruoli (`--attenzione`, `--superficie`, `--testo-2`), mai la tavolozza.
- **Icone** (`icons.js`): tratto 2,2 con estremi tondi, 24 px, un significato per icona (registro `SIGNIFICATI`,
  controllato dalle prove). Nuove del 12/12: `suono`, `vibra`, `podio`, `scontro`, `tabellone`, `lampo`.
- **Forme**: raggi 8 · 14 · 20 · 22 e pillola; pulsanti e tessere con lo spessore sotto (4 px), che si schiaccia al tocco.
- **Spazi**: 8 · 16 · 24 · 32 · 48; bersagli da toccare di 44 px almeno (anche la «i»: tondo di 24 dentro un'area di 44).
- **Movimento**: le quattro durate e le tre curve di `13`; un controllo che cambia stato lo fa in 100-200 ms; la
  scelta di una tessera «salta» una volta (320 ms, curva d'enfasi); con «meno movimento» tutto resta fermo.

## 4. Componenti nuovi

Stanno in `apps/hub/src/info.js` (HTML e comportamento) e `apps/hub/src/controlli.css`. CSS per le TV: niente
annidamento, `:has`, miscele di colori.

### 4.1 Il punto «i» e il fumetto

`puntoInfo(testo, { di })` disegna una «i» tonda; al tocco apre un fumetto crema con la frase, sotto o sopra la «i»,
dentro lo schermo. Si chiude al tocco dopo, con Esc, quando la pagina scorre. Il nome per il lettore di schermo è
«Spiega: Ritmo». `installaInfo()` (chiamato una volta da `main.js`) lo fa funzionare ovunque, anche dentro i fogli.

Quando si usa: la frase **spiega** una scelta o un dato, e chi gioca spesso non ha bisogno di rileggerla.
Quando no: errori, conferme prima di un'azione che non si annulla, il motivo per cui una scelta è spenta, la regola
«da ricordare» di un gioco, lo stato vuoto di una pagina. Quelle restano scritte.

### 4.2 L'interruttore

`interruttore({ act, acceso, val, icona, nome, info })`: icona, nome, pomo. Acceso è oro con il pomo scuro a destra.
Per ogni sì/no che vale subito (suoni, vibrazione, reazioni). `role="switch"`, `aria-checked`, il nome nell'`aria-label`.
Due scelte che non sono un sì/no («Un tocco» / «Due tocchi») restano pillole.

### 4.3 Le tessere di scelta

Per scegliere una cosa fra due-quattro che hanno bisogno di una spiegazione: griglia a due colonne, in ogni tessera
il disegno in un tondo, il nome, **i numeri in etichette** («Vinci +3», «Pari +1») e la «i» nell'angolo con la frase
intera. Scelta: bordo e tondo d'oro, lo spessore diventa oro. Spenta: sbiadita, non si tocca. Oggi: formato e punti
di una lega (`SEGNI_FORMULA`, `SEGNI_FORMATO` in `leghe.js`; le frasi restano in `packages/leghe`).

### 4.4 Indicatori al posto delle frasi

- **Forza del computer**: tre tacche che salgono, piene fino al livello («Facile» una, «Bravo» tre). La frase («Si
  ricorda le carte uscite.») va al lettore di schermo.
- **Punti del livello**: stella, numero e «/ 100» sotto la barra, non «0 punti su 100».
- **Dati di un gioco**: etichette incassate con icona e cifre.
- **Righe che si aprono** (`apribile` di `regole.js`): la domanda in vista, la risposta al tocco.

### 4.5 Posti compatti sul telefono (G22, 14/12/2026)

Sul telefono, e sul tavolo del computer di un giocatore (`.tel`), il posto di un avversario mostra la pedina, il nome e
lo stato che cambia la mossa («Chiama», «Passo», il mazziere, le carte in mano). I conti (prese, punti, gettoni, vite,
scope, traguardo) si aprono toccando un nome qualsiasi, per tutti i posti insieme, e si chiudono con un altro tocco. La
scelta resta sul telefono (`desco.posti`). La TV mostra sempre tutto.

- I conti si disegnano con `conta()` di `frasi.js` (`data-k="conta-<icona>"`): la regola di `partita.css` li riconosce
  da soli se stanno in un posto con «posto» nella classe (`.t-posto`, `.bc-posto`, `.sc-posto`…) o in un `.chi`.
- Il nome si tocca se è un `.chi` dentro `.tel-tavolo` (`nomeToccato` di `posti.js`) e non sta in un pulsante o in una
  mossa del gioco (`button`, `[data-play]`, `[data-act]`: lì il tocco fa la mossa). Il proprio posto porta `mio` e resta
  aperto. L'avviso «Tocca un nome…» compare la prima volta che ci sono conti chiusi e non prende il tocco.
- Un gioco con classi diverse (la Dama ha `.dm-chi`) aggiunge nel suo CSS la stessa regola con il proprio nome,
  nascondendo con `clip` e mai con `display: none`: il lettore di schermo deve leggere i conti anche chiusi.
- Un conto che è lo stato della mano (i punti del Sette e mezzo, il mucchio del Rubamazzo, le carte in mano) non si
  disegna con le icone nascoste (`NASCOSTI` di `posti.js`), oppure resta fuori da un posto.
- Prova: `node tools/e2e/hub-partita.mjs B-13` (Briscola chiamata in cinque: chiusi, tocco, aperti, ricordati, TV).

## 5. Stati (uguali ovunque)

| Stato | Come si vede |
|---|---|
| Azione principale | pulsante oro con lo spessore, uno per schermo |
| Scelto, acceso | oro: fondo della pillola, bordo della tessera, interruttore |
| Non scelto | incassato nel panno, filo avorio |
| Spento | sbiadito (45-55 %), senza spessore; il motivo scritto sotto se non è ovvio |
| Premuto | scende di 2 px, lo spessore si accorcia |
| Fuoco da tastiera o telecomando | anello bianco di 3 px |
| Attesa | clessidra e la parola («In arrivo», «Un momento…») |
| Errore | testo corallo, una riga, sotto il controllo |
| Fatto | spunta verde salvia e la parola |

## 6. Per chi aggiunge una schermata

1. Una sola azione principale. I numeri con l'icona. I titoli di tre parole.
2. Prima di scrivere una frase: può essere un disegno, un'etichetta, una tacca, un colore di stato? Se spiega e
   basta: `puntoInfo`.
3. Sì/no: `interruttore`. Due-quattro scelte con spiegazione: tessere. Scelte corte: pillole.
4. Nei posti al tavolo del telefono: pedina, nome e stato; i conti con `conta()`, che si aprono con un tocco (§4.5).
5. `node tools/qa/parole.mjs` dopo la build: il primo schermo non deve crescere. Poi `npm run e2e:design`.

## 7. Che cosa resta

- **Non verificato**: telefoni veri, TV vera, iPhone («DA VERIFICARE SU IPHONE»), lettore di schermo vero sul fumetto.
- Le pagine dei giochi (`games/*/ui.js`) hanno già i tetti di parole di `09` §2 e non sono state riscritte: prendono
  il carattere e i pesi nuovi dai token. L'audit visivo di tutte le partite (`tools/qa/visivo.mjs`) è stato rifatto
  con il carattere nuovo.
- Le pagine dell'account e delle classifiche sono spente e hanno poche parole: non toccate.
- «Tutte le regole» di un gioco resta una pagina da leggere: è il posto giusto per le frasi.

## 8. Le schermate di gioco, una per una (12/12/2026)

Richiesta di Sergio: ridisegnare le schermate di gioco una per una. Audit fatto su 661 schermate
(`tools/qa/visivo.mjs`: ogni gioco in quattro momenti, su telefono piccolo, telefono, computer e TV) con il carattere
nuovo. **Esito onesto**: le schermate di gioco usavano già un sistema solo (nastro «Tocca a te», pedine, conti a
etichetta, tetto di 12 parole per schermo, `apps/hub/src/frasi.js`); non c'era una schermata da rifare da capo.
Quello che mancava erano le frasi «nude» rimaste in mezzo al tavolo e alcuni danni del carattere più largo.

Regola nuova per tutti i giochi: **una mossa appena fatta si dice con la pedina di chi l'ha fatta** (`chiFa` di
`frasi.js`), mai con una frase sola: «(pedina) Anna pesca da (pedina) Carla».

| Gioco | Stato all'audit | Che cosa è cambiato |
|---|---|---|
| Briscola, Scopa, Scopone, Rubamazzo, Tressette | già a icone e conti; nessuna frase fissa | fine partita: «Cambia gioco» non tocca più il bordo (vale per tutti i giochi) |
| Briscola chiamata | l'asta dice «Tocca a te: chiami o passi» senza nastro | lasciata così: con il nastro le carte escono dal telefono da 360 px (provato) |
| Sette e mezzo | pulito | niente |
| Cucù | 21 parole nel turno | «Cambio» e «Pesco» spiegati dietro la «i» della riga del giro; «Bruno sta.» |
| Mercante in fiera | nomi delle figure tagliati («Il Rinoceronte») | i nomi dentro le figure usano il carattere delle carte, più stretto |
| Asino | «Anna pesca da Carla» come frase | pedine di chi pesca e di chi dà |
| Trentuno | «Anna scarta.» come frase; nome tagliato in 7 a 360 px | pedina di chi ha mosso; nome più piccolo sul telefono stretto |
| Domino | «Bruno pesca» come frase | pedina di chi ha mosso |
| Diecimila | «+1100 · Bruno si ferma» | il numero grande e la pedina di chi si ferma |
| Quiz, Nomi cose città | il nome del gioco andava su due righe nella barra | nomi lunghi un punto più piccoli (vale per tutti) |
| Scala 40, Burraco, Tombola, Oca, Mimì, Solitario, Dama, Scacchi, Backgammon | puliti | niente |

Lasciato di proposito: nel Burraco e nella Scala 40 «Tocca a te» è una pillola piccola e non il nastro, perché la
mano ha tante carte e l'altezza serve a quelle. Nel Burraco l'audit segna le carte «fuori in basso»: è la mano che
scorre, com'era prima.

**Non verificato**: telefoni e TV veri, iPhone.
