# La voce narrante di Desco

Richieste di Sergio del 22/12/2026: la Tombola con una voce che chiama i numeri e i secondi a scelta, poi un narratore per
tutti i giochi «dove può fare davvero la differenza». Decisione: `docs/DECISIONI.md` G33.

## 1. Che cosa fa

- **Parla la TV**, non i telefoni. Senza una TV collegata parla il telefono del capotavola solo per «Ascolta».
- **Tombola**: ogni numero si chiama per intero e poi cifra per cifra («Sessantotto! Sei, otto!», «Sette! Zero, sette!»).
  Se c'è tempo prima del numero dopo si dice anche la figura della Smorfia scelta. I premi si annunciano.
- **Secondi tra due numeri**: 3, 5, 8, 10, 15, 20 o uno a piacere da 3 a 60 (di solito 8), dal tavolo prima del «Via!» e
  durante la partita. Il numero dopo aspetta sempre la fine della chiamata più 0,9 secondi: con 3 secondi una chiamata
  lunga sposta il numero di qualche decimo, non lo copre mai.
- **Pausa e «Riprendi»**: il capotavola, dal tondo in alto sul telefono o dal foglio. In pausa la voce tace.
- **Foglio «Voce e ritmo»** (dalla riga «Voce» del tavolo e dal menu «⋯»): secondi, voce accesa o spenta, volume della voce,
  «Ascolta», quanto parla (poco, normale, tanto), volume degli effetti. Volumi e stile valgono per la serata; voce e
  quanto parla si scelgono gioco per gioco. Il telefono del capotavola le ricorda e le dà al tavolo dopo.

## 2. Quando parla

| Classe | Che cos'è | Poco | Normale | Tanto |
|---|---|---|---|---|
| `serve` | Ciò che serve per giocare: numero uscito, risposta giusta, lettera, «busso», ultimo giro, scacco | sì | sì | sì |
| `segue` | Ciò che aiuta a seguire: inizio, scopa, burraco, premi, chi ha vinto, chi deve giocare da un po' | no | sì | sì |
| `gioca` | Le battute | no | no | sì |

- I turni **non** si annunciano a ogni mossa: sulla TV si vedono già e in una serata sarebbero centinaia. Si chiama il
  giocatore solo se non gioca da 25 secondi (45 dove si riordina la mano), una volta per turno, con il suo animale:
  «Volpe, tocca a te!». Il nome scritto dalla persona non si dice: servirebbe mandarlo a un servizio che lo pronunci.
- La voce non dice mai carte private: legge la vista della TV, che non le ha.

## 3. Gioco per gioco

| Giochi | Voce | Che cosa dice |
|---|---|---|
| Tombola (Smorfia napoletana, siciliana, solo numeri) | protagonista, teatrale | numeri, figure, premi, «manca un numero» |
| Mercante in rete | banditore | uno, due, tre dell'asta; ogni carta estratta |
| Cavadduzzu | cronista | partenza, chi è quasi arrivato, chi vince |
| Quiz delle feste | conduttore | ultima domanda, spareggio, risposta giusta |
| Nomi, cose, città · Mimi | conduttore | lettera, stop, via, tempo scaduto |
| Gioco dell'oca | cantastorie | caselle speciali |
| Cucù, Sette e mezzo, Trentuno, Asino, Rubamazzo | conviviale | i momenti che si gridano al tavolo |
| Scopa, Scopa d'assi, Scopone, Cirulla | breve | scopa, settebello, napola, busso, ultima mano |
| Briscola, Briscola chiamata, Tressette, Traversone | molto discreta | mazzo finito; nel Tressette busso, striscio e volo |
| Burraco, Scala 40, Ramino | molto discreta | burraco, pozzetto, apertura, chiusura, ultimo giro |
| Scacchi, Dama, Domino | quasi muta | scacco, dama, domino, chi vince |
| **Solitario, Backgammon, Diecimila** | **nessuna** | si gioca da soli, oppure ogni tiro si vede già e la voce lo ripeterebbe |

Le battute sono in `games/voce-copione.js` (420, circa 11.000 caratteri), i momenti in `games/voce-racconto.js`. Un gioco
futuro riceve da solo inizio, fine e chiamata di chi tarda; si aggiunge altro solo per ciò che al tavolo si direbbe a voce.

## 4. Come è fatto

1. Il tavolo (`services/table/src/table.js`) tiene secondi, pausa e impostazioni e li manda a tutti: messaggi `passo`,
   `pausa`, `audio`, `prova-voce`, solo dal capotavola. `rules.passo` dice i secondi ammessi; `rules.automatica` riceve
   `{ passo, audio }` e calcola quando esce il numero dopo con le durate vere (`games/tombola/voce.js`).
2. `games/voce-racconto.js` confronta due stati della TV e ne ricava gli annunci; le targhe che parlano sono in `SCENE`.
3. `packages/narratore/src/narratore.js` è la coda: una voce alla volta, prima `serve`, scadenze, gruppi, ogni annuncio una
   volta sola, niente racconto del passato dopo un ricaricamento.
4. `apps/hub/src/voce-tavolo.js` suona: file scaricati prima, compressore per le TV, effetti separati. Se l'audio della TV è
   bloccato esce «Premi OK per sentire la voce».
5. Se manca una registrazione legge la voce italiana del dispositivo; se non c'è neanche quella, il gioco va avanti muto.

**Più lingue**: oggi solo italiano, come il prodotto. Copione e file sono separati per stile: una lingua nuova è un altro
copione e un'altra cartella.

## 5. Registrare o cambiare la voce

Battute registrate prima, non lette sul momento: niente attesa, niente costo per partita, niente dati a un fornitore
mentre si gioca. Il fornitore serve una volta sola, con il sì di Sergio sulla spesa.

```sh
node tools/voce/monta.mjs --copione > battute.json     # che cosa registrare
node tools/voce/monta.mjs <cartella-grezzi> casa-1     # taglia i silenzi, -16 LUFS, mp3, durate
npm run build && node tools/e2e/hub-voce.mjs           # TV e due telefoni veri nel browser
```

Una registrazione nuova va in una cartella con un numero nuovo (`casa-2`): i file si tengono in memoria per un anno.
**Fatto il 22/12/2026 (`casa-1`)**: la voce è «Leo», scelta da Sergio dopo i campioni (la stessa dei Reel), con Higgsfield,
modello `elevenlabs_v4` con `dialogue`; circa 62 crediti in tutto. 420 battute, 5,6 MB, numeri fino a 2,7 secondi. Come
rifarla spendendo poco: gruppi di 10-12 battute con la stessa regia, separate da `[long pause]` (un lavoro costa almeno
0,23 crediti, quindi una battuta alla volta costa molto di più), poi si tagliano sui silenzi più lunghi e si trascrive ogni
pezzo **da solo** (su un file lungo il trascrittore si ferma presto). Le battute uguali si registrano una volta.

Se `STILE_REGISTRATO` è `null` parla la voce del dispositivo.

## 6. Che cosa è provato

Con la voce vera, in Chromium: ogni chiamata parte con il suo numero sullo schermo, nessuna si sovrappone a 3
secondi, pausa e ripresa, impostazioni ricordate, voce spenta, audio bloccato, Scopa. Ogni battuta è stata trascritta in automatico e il
volume misurato (tutte vicine a -16 LUFS). **Non provato**: il tono, che nessun agente può sentire (lo giudica Sergio); TV vere, Chromecast,
AirPlay, iPhone, volume in una stanza, la voce del dispositivo sulle TV (molte non ne hanno una italiana).
