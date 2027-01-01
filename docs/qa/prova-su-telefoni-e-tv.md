# Prova su telefoni e TV veri · la lista per l'utente (L2 e L4)

Scritta l'11/12/2026. Finora Desco è stato provato solo nel browser di prova (Chromium su un computer): nessuna
riga qui sotto è stata verificata su un dispositivo vero. Serve una mezz'ora, due telefoni (meglio se uno è un
iPhone), la TV e la stessa rete Wi‑Fi. Per ogni riga basta scrivere «va» o che cosa succede; le schermate aiutano.

Indirizzo: `simulatorhub.s-porcelli.workers.dev`

## 0. Il sito è quello nuovo (1 minuto)

- [ ] In fondo a una partita di Briscola contro il computer compare la coppa sopra il risultato (passo 66).
- [ ] «Come funziona» › «Altro» mostra le voci «Informativa sui dati» e «Termini».

Se mancano, il sito non si è aggiornato: dirlo a un agente (il problema è nella bacheca, `Il sito non si aggiorna`).

## 1. Da soli sul telefono (5 minuti, su ogni telefono)

- [ ] La pagina d'inizio entra nello schermo senza scorrere di lato.
- [ ] «Gioca» › Briscola › «Contro il computer»: le carte si trascinano sul tavolo con il dito, senza scatti.
- [ ] La carta si può giocare anche con due tocchi (tocco, poi tocco sul tavolo).
- [ ] I suoni si sentono; con il telefono in silenzioso non suona niente.
- [ ] A fine partita: coppa, punti, «Controlla la partita» apre il foglio con le tre spunte.
- [ ] «Fai un giro di prova» nelle regole di un gioco parte e si chiude.
- [ ] Chiudi il browser e riaprilo: nome e animale sono ancora lì.

**DA VERIFICARE SU IPHONE** (Safari): tutte le righe sopra, e in più Burraco e Scala 40 (tante carte in mano:
si leggono? si trascinano?), la barra di Safari non copre i tasti in basso, il telefono non si spegne durante la partita.

## 2. Due telefoni, senza TV (5 minuti)

- [ ] Sul primo telefono: «Gioca» › Scopa › «Con gli amici». Compare il codice di cinque lettere e il QR.
- [ ] Il secondo telefono entra con il QR; poi di nuovo con «Hai un codice?».
- [ ] Ognuno vede solo le sue carte. Il turno si capisce.
- [ ] Blocca lo schermo del secondo telefono per un minuto e riaprilo: rientra al suo posto da solo.
- [ ] Spegni il Wi‑Fi del secondo telefono a metà partita e riaccendilo: rientra.
- [ ] Una reazione (la faccina) arriva sull'altro telefono.

## 3. Con la TV (10 minuti)

Ci sono tre strade. Provarle nell'ordine: la prima che funziona è quella buona per quella TV.

| Strada | Come | Che cosa aspettarsi |
|---|---|---|
| A. Il browser della TV | Sulla TV apri il browser, scrivi l'indirizzo, «Usa questo schermo come TV» | La TV mostra il codice e il QR; i telefoni entrano |
| B. Chromecast o Google TV | Sul telefono Android con Chrome: «Gioca» › il gioco › «Con gli amici», poi nel salotto «Collega la TV» | La TV apre il tavolo, il telefono tiene le carte |
| C. Schermo duplicato | iPhone: Centro di Controllo › Duplica schermo. Android: Impostazioni rapide › Trasmetti. Poi «Usa questo schermo come tavolo» | La TV mostra lo schermo del telefono, che fa da tavolo; si gioca dagli altri telefoni |

Per ogni strada:

- [ ] La TV arriva al tavolo (se no: dove si ferma? che cosa scrive?).
- [ ] Da tre metri si leggono nomi, punti e carte.
- [ ] Niente è tagliato ai bordi dello schermo.
- [ ] Le carte si muovono senza scatti; se scattano, dirlo .
- [ ] Una partita intera di Briscola in due e una di Tombola arrivano alla fine con la classifica.
- [ ] Sulla TV non compare mai una carta in mano a un giocatore.

**TV Samsung UE32J6300 (2015)**: il suo browser è vecchio e la strada A può non partire. Se non parte, scrivere
che cosa si vede (pagina bianca, errore, pagina a metà). Il piano B è l'app in `apps/tv-samsung` (serve un computer
con Tizen Studio: `apps/tv-samsung/LEGGIMI.md`), anche lei mai provata su una TV vera.

## 4. Tanti giocatori (quando capita)

- [ ] Sette e mezzo o Cucù con sei o più telefoni: sul telefono piccolo nessun tasto esce dallo schermo.
- [ ] Scopa in quattro senza TV su un telefono piccolo: il tavolo oggi non entra tutto (problema noto, in attesa
  di una scelta di disegno).

## Dove scrivere i risultati

A un agente, a parole: li riporta nella bacheca come risposta alla richiesta «Prova sulla TV Samsung UE32J6300 e
sui telefoni veri».

## Misurare se un gioco entra nel telefono (per gli agenti)

`npm run build && node tools/qa/telefono.mjs --giochi <id> --semi 2` gioca partite intere, tiene le situazioni più piene e le disegna su sei
schermi (da 320 × 568 a 412 × 732: l'altezza che resta con le barre in vista). Dice che cosa scorre, che cosa esce, che cosa non si tocca e quali
scritte sono tagliate. `--testo 1.3` ingrandisce la scritta come fa il sistema, `--foto <cartella>` salva le schermate che non vanno
(`--tutte`: tutte), `--misure` stampa le altezze. I conti del tempo lì sono numeri enormi: l'orologio del tavolo simulato è fermo, non è un difetto.
I gesti con il tavolo rimpicciolito: `LARGO=360 ALTO=560 node tools/e2e/hub-gesti-giochi.mjs <id>`.

## Simulare iPhone e TV (per gli agenti, prima della prova vera)

Aggiunto il 13/12/2026. Le prove nel browser (`tools/e2e/`) girano di base nel Chromium di Playwright. Con due
variabili le stesse prove mettono i telefoni in **WebKit**, il motore di Safari, con lo schermo, la densità, il tocco e
la firma di un iPhone 13, e la TV in un **Chromium 94**, il più vecchio fra quelli delle TV Samsung recenti
(Chromium 94-108). Lo fa `tools/e2e/lib/motori.mjs`, che tutte le prove usano al posto di `chromium.launch()`.
È una simulazione: **non sostituisce** l'iPhone e la TV veri (niente Safari vero, niente telecomando, niente rete di
casa), ma trova prima i difetti di WebKit e del CSS vecchio. La TV Samsung UE32J6300 di Sergio (2015) ha un motore
del 2013 che non disegna Desco: per lei vale la pagina specchio (G17), che il telefono disegna a 1280×720.

Come procurarsi i motori (una volta per macchina, fuori dal repository; non toccare i browser già installati in
`/opt/pw-browsers`):

```sh
# WebKit di Playwright in una cartella a parte (--no-remove: non cancella gli altri browser)
PLAYWRIGHT_BROWSERS_PATH=$HOME/pw-webkit npx playwright install --no-remove webkit
# le librerie di sistema che WebKit chiede (Ubuntu 24.04)
sudo apt-get install -y libgtk-4-1 libgraphene-1.0-0 libevent-2.1-7t64 libgstreamer-gl1.0-0 \
  libgstreamer-plugins-bad1.0-0 libavif16 libwayland-server0 libmanette-0.2-0 libenchant-2-2 libsecret-1-0 libgles2
# Chromium 94 (build 911494) dagli archivi dei build di Chromium
curl -LO https://storage.googleapis.com/chromium-browser-snapshots/Linux_x64/911494/chrome-linux.zip && unzip chrome-linux.zip
```

Come si usano:

```sh
export WEBKIT=$HOME/pw-webkit/webkit-<numero>/pw_run.sh      # i telefoni in WebKit come un iPhone 13
export TV_CHROMIUM=$PWD/chrome-linux/chrome                   # la TV in Chromium 94
export TV_SCHERMO=1280x720                                    # facoltativo: la TV grande come la pagina specchio
node tools/e2e/hub-prova.mjs && node tools/e2e/hub-giochi.mjs
```

La prima riga di ogni prova dice che motori usa («motori: telefoni: WebKit 26.6 come iPhone 13 · TV: Chromium
94.0.4606.0»). Un contesto è «di un telefono» se ha il tocco o è largo meno di 700 px; è «della TV» se è largo
almeno 1600 px. `hub-gesti.mjs` e `hub-gesti-giochi.mjs` trascinano le carte con il protocollo di Chromium (CDP,
tocchi veri con più dita): vanno lanciate senza `WEBKIT`.

Il WebKit di Playwright simula la rete diversamente da Chromium (visto il 13/12/2026). Non sono difetti di Desco, ma
le prove ne tengono conto:
- la rete spenta (`setOffline`) ferma anche la pagina che darebbe il service worker («WebKit encountered an internal
  error»), mentre con il server spento davvero la pagina si riapre. Nelle prove «senza rete» (`hub-casa.mjs`,
  `hub-solitario.mjs`) la rete si toglie con `senzaRete()` di `motori.mjs`, che in WebKit spegne il server;
- la rete spenta non ferma i WebSocket: il telefono si ricollegava al tavolo in un attimo. In `hub-rete.mjs`, finché la
  rete manca, i collegamenti nuovi si chiudono appena aperti (`rete()`, con `routeWebSocket`);
- `route` non vede le richieste di una pagina che il service worker controlla: in `hub-rete.mjs` il telefono della
  strada morta (Bruno) gira senza service worker (`serviceWorkers: 'block'`);
- un telefono che deve essere Android (Chrome con il Cast, l'app Desco per Android, Samsung Internet) si apre con
  `android: true` e resta in Chromium con la sua firma (`hub-trasmissione.mjs`).
