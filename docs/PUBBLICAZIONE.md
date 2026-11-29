# Pubblicazione su Cloudflare e prima prova a casa

Decisione D9 (`docs/DECISIONI.md`): il sito e il servizio di abbinamento stanno su Cloudflare, in un solo Worker
(`wrangler.jsonc`): le pagine costruite in `dist/` e le stanze (Durable Object con storage SQLite, disponibile anche nel
piano gratuito). Cloudflare ricostruisce e pubblica il sito da GitHub a ogni push (Workers Builds): nessuna chiave o
password passa dall'agente.

Stato: **pubblicato il 29/11/2026** su `https://simulatorhub.s-porcelli.workers.dev`; si aggiorna da solo a ogni push sul
branch di produzione.

Account: lo stesso già usato per il simulatore di tennis (29/11, l'utente). Il Worker `simulatorhub` è nuovo e separato:
non usa né modifica i Worker, i bucket e i siti del tennis (decisione D1). Diversamente dal tennis non c'è uno zip da
caricare a mano: il servizio di abbinamento è un Durable Object, che non si carica con uno zip di pagine statiche;
lo pubblica Cloudflare da GitHub.

## 1. Collegare il repository (una volta sola, lo fa l'utente)

I nomi dei menu possono cambiare leggermente (italiano o inglese).

1. Crea un account gratuito su Cloudflare (`dash.cloudflare.com`), se non ce l'hai.
2. Nel pannello: **Compute (Workers)** › **Workers e Pages** › **Crea** › **Importa un repository** (*Import a
   repository*).
3. Collega GitHub: autorizza l'app di Cloudflare sull'organizzazione `sporcellifitp`, solo per il repository
   `simulatorhub`.
4. Scegli `simulatorhub` e imposta:
   - **Nome del progetto**: `simulatorhub` (deve essere uguale al `name` di `wrangler.jsonc`);
   - **Branch di produzione**: `claude/vibrant-cerf-nvguw5` (finché non c'è `main`);
   - **Comando di build**: `npm run build` (facoltativo: Cloudflare esegue sempre `npm clean-install`, e lo script
     `prepare` di `package.json` costruisce già `dist/`; al primo deploy il campo era vuoto e il deploy falliva per la
     cartella `dist` mancante: da qui lo script `prepare`);
   - **Comando di deploy**: `npx wrangler deploy` (quello predefinito);
   - **Cartella principale**: `/`.
5. Avvia la prima pubblicazione. Alla fine Cloudflare mostra l'indirizzo, del tipo
   `https://simulatorhub.<tuo-sottodominio>.workers.dev`. Se è il primo Worker dell'account, chiede prima di scegliere
   il sottodominio.
6. Manda l'indirizzo all'agente (non è un segreto): lo segna qui sotto e prepara la prova.

Da sapere:
- Node: il file `.node-version` chiede Node 22 alla build di Cloudflare.
- Per i branch diversi da quello di produzione Cloudflare carica una «versione di anteprima» senza pubblicarla; le
  anteprime con un indirizzo proprio potrebbero non essere disponibili per i Worker con Durable Object (da verificare).
- TURN non è ancora configurato: se telefono e computer non riescono a parlarsi direttamente (rete «ospiti», rete
  aziendale), il collegamento non parte. Si aggiunge dopo la prima prova, se serve.
- Costi e limiti del piano gratuito: da controllare nel pannello di Cloudflare; l'agente non li ha verificati.

Indirizzo pubblicato: **`https://simulatorhub.s-porcelli.workers.dev`** (primo deploy riuscito il 29/11/2026 dopo
l'aggiunta dello script `prepare`). Prova nel browser contro il sito pubblicato:

```bash
BASE=https://simulatorhub.s-porcelli.workers.dev npm run e2e
```

## 2. Prima prova insieme a casa (MS-V-01, livello L2)

Serve: il computer e il Samsung Galaxy S24 Ultra sulla **stessa Wi-Fi**, 15 minuti, il laccio da polso se c'è.

| # | Che cosa fai | Che cosa dovresti vedere | Che cosa annoti |
|---|---|---|---|
| 1 | Apri l'indirizzo del sito sul computer (Chrome o Edge) | «Collega il telefono» con un QR; in alto «server collegato» | se il QR non compare |
| 2 | Inquadra il QR con la fotocamera del telefono e apri il link in Chrome | sul telefono «Prima di iniziare» con l'avviso del laccio | se si apre in un'altra app |
| 3 | Tocca «Continua e attiva i sensori» | forse Chrome chiede il permesso per i sensori di movimento: consenti | se la richiesta compare o no |
| 4 | Tieni il telefono dritto davanti a te, fermo | il telefono passa a «Ora ruotalo piano» | quanto tempo ci mette |
| 5 | Ruotalo piano avanti, indietro e di lato | «Collegato allo schermo»; sullo schermo «Giocatore 1 · pronto» | ordine degli assi e segno scritti su telefono e schermo |
| 6 | Fai qualche movimento veloce, come un colpo | sullo schermo le curve si muovono e compaiono i «gesti riconosciuti» | se ogni colpo compare una volta sola |
| 7 | Leggi la scheda «Giocatore 1» sullo schermo | Hz ricevuti, rete («rete locale»), latenza p50/p90 | foto o screenshot della scheda |
| 8 | Spegni lo schermo del telefono per 5 secondi e riaccendilo | lo schermo segnala «schermo del telefono spento», poi torna normale | se il telefono si ricollega da solo |
| 9 | Sul telefono spegni la Wi-Fi per 10 secondi e riaccendila | il collegamento si perde e torna senza inquadrare di nuovo il QR | quanto tempo ci mette a tornare |
| 10 | (facoltativo) Ripeti dal punto 2 con il telefono su rete mobile | si collega «attraverso il router» o non si collega | il risultato |

L'agente registra gli esiti in `docs/VALIDAZIONE.md` (livello L2) con i numeri e i problemi trovati.

## 3. Registrazioni dei gesti (milestone M3, quando c'è tempo)

Servono a misurare quanto bene la piattaforma riconosce i gesti chiave dei quattro giochi, e quindi a scegliere il
primo gioco con i numeri (decisione E6). Ogni sessione dura pochi minuti.

1. Collega il telefono come al solito, fino a «pronto».
2. In fondo allo schermo, **Laboratorio: registra i gesti**: scegli il gioco, leggi presa e spazio, metti la spunta del
   consenso e premi **Inizia la registrazione**.
3. Per ogni gesto lo schermo scrive che cosa fare, conta «Preparati…» e poi **ORA!** con un suono; lo stesso testo
   compare sul telefono. 10 ripetizioni per gesto; «Ferma dopo questo gesto» interrompe.
4. Alla fine compare il riepilogo (riconosciuti, doppi, tempo di reazione) e **Scarica il file**: un file
   `simulatorhub-<gioco>-<data>.jsonl` nella cartella dei download. Nessun dato personale, nulla va a un server.
5. Manda i file all'agente (allegati nella chat). Ordine consigliato: tennis tavolo, pickleball, golf, bowling,
   «movimenti normali» (30 secondi senza colpi, per contare i falsi positivi).

Analisi (agente):

```bash
node tools/lab/analizza.mjs simulatorhub-table-tennis-2026-11-29.jsonl
```

```bash
node tools/lab/analizza.mjs simulatorhub-table-tennis-2026-11-29.jsonl --confronta=minPeak=200,on=120
```

