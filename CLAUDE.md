# CLAUDE.md · istruzioni permanenti per ogni agente (Tavolata, repository SimulatorHub)

Repository: `sporcellifitp/simulatorhub`. Dal 03/12/2026 il progetto è un **Gaming Hub** («Tavolata», nome di lavoro):
giochi di carte e da tavolo tradizionali sul web. **Il telefono è l'area personale del giocatore** (le sue carte, le
sue mosse), **la TV o il computer è il tavolo condiviso**. Tre modi: insieme nella stessa stanza, a distanza, da soli
contro il computer. Il vecchio concept (giochi sportivi con il telefono come controller di movimento) è **abbandonato**
per decisione dell'utente: il suo codice resta nel repository come archivio e non si sviluppa più.
Documenti del nuovo progetto: `docs/gaming-hub/` (audit, catalogo, strategia, percorsi, identità, architettura,
roadmap, ricerche con le fonti).

## Separazione dal simulatore di tennis

Il simulatore di tennis NATPF (`sporcellifitp/fitp-simulator`) è un progetto separato: **non si modifica, non si
unisce, non se ne importa codice**.

## Prima di iniziare

0. Leggere `docs/RIPARTENZA_AGENTI.md`: lavori in corso, rami salvati, ordine dei prossimi passi e il Registro da
   aggiornare a ogni passo.
1. Leggere `docs/AGENT_HANDOFF.md` (stato, prossimo passo, domande aperte) e `docs/gaming-hub/07-roadmap.md`.
2. `git fetch`, `git status -sb`, `git log --oneline -10`: se repository e documenti divergono, vale il repository.

## Regole di prodotto (non negoziabili)

- **Regole tradizionali**: non si inventano regole né si semplificano per comodità. Le varianti riconosciute si
  documentano con la fonte e si scelgono prima della partita (`options` del gioco). Prima di scrivere un motore le
  regole si rileggono sulla fonte originale (le ricerche in `docs/gaming-hub/ricerca/` dichiarano che cosa è verificato).
- **Niente giochi proprietari**, niente nomi che sono marchi, niente disegni ricalcati da mazzi in commercio: carte e
  figure si disegnano da zero. Controllare `docs/gaming-hub/ricerca/proprieta-intellettuale.md` prima di aggiungere un
  gioco al catalogo.
- **Mai denaro sul tavolo**: dove la tradizione prevede una posta, gettoni di gioco senza valore che non si comprano e non
  si vincono. Nei testi mai «soldi», «scommessa», «vincita». I Descoin (G14) si ricevono giocando, non si comprano, non
  si mettono in gioco e non si cambiano in niente; con l'account si potranno vendere in euro solo cose da guardare
  (dorsi, panni, cornici), mai premi a sorte, mai vantaggi in partita.
- **Le informazioni private non lasciano il tavolo durante la partita**: lo stato completo vive solo dove gira il
  tavolo (server); telefoni e TV ricevono la propria vista. Ogni gioco ha prove che cercano le carte altrui nella vista.
  A partita finita, e solo allora, il tavolo manda a tutti la prova del mazzo sigillato (G13: numero di partenza,
  numeri dei telefoni, regole e mosse; `packages/engine/src/sigillo.js`), che fa vedere anche le carte degli altri.
- **L'interfaccia non applica regole**: chiede le mosse valide e disegna la vista.
- Si gioca senza account e senza installare niente: l'ospite sceglie un nome e un animale (ricordati sul suo telefono) e
  non dà altri dati. Il suo cammino (livello, traguardi) resta sul telefono e non entra in classifica. Quando le
  classifiche saranno accese (G14) il server terrà dell'ospite solo un codice anonimo, il nome e i risultati, e li
  cancellerà dopo 12 mesi senza giocare. L'account è **facoltativo** (G10): dai 14 anni, solo email, nome utente, nome
  visibile, statistiche e consensi; risultati, statistiche e Descoin li scrive solo il server (il tavolo), mai il client.
- Testi in italiano semplice; documenti in italiano. Niente dipendenze pesanti. Il CSS dell'hub deve reggere i
  browser delle TV (Chromium 94-108): niente nesting, `:has`, `color-mix`.

## Durante il lavoro

- Passi piccoli: prove verdi (`npm test`) → commit descrittivo → push → `docs/AGENT_HANDOFF.md` aggiornato (diario in
  fondo). Mai `--force`. Il branch `claude/vibrant-cerf-nvguw5` **pubblica da solo sul sito** a ogni push: niente push
  con prove rosse.
- **Validazione progressiva**: L0 prove automatiche · L1 browser in sviluppo (`npm run e2e:hub`) · L2 telefoni e TV
  dell'utente · L4 iPhone (nessun dispositivo: «DA VERIFICARE SU IPHONE») · L5 altre persone. Nulla è «validato»
  perché funziona in sviluppo.
- Non fingere: ciò che non è stato provato si scrive come non verificato.
- **Decisioni dell'utente: sempre in forma visiva** (richiesta del 04/12/2026). Quando l'utente deve scegliere, gli si
  mostra che cosa cambia: schermate vere di Tavolata per ogni opzione (o un disegno chiaramente marcato come tale se
  l'opzione non esiste ancora), esempi delle altre piattaforme, pro e contro brevi, la proposta. In una pagina privata
  (artifact), mai solo a parole.

## Come si aggiunge un gioco

`games/<id>/rules.js` (contratto in `packages/engine/src/match.js`), `bot.js` se ha senso, `ui.js`, `style.css`,
`test/games/<id>.test.mjs`; poi una riga in `games/index.js`, `games/catalog.js`, nella mappa `UI` di
`apps/hub/src/main.js`, in `GIOCHI` di `test/table/sigillo.test.mjs` e, se il gioco ha carte da mostrare nel foglio
«Controlla la partita», in `games/carte-date.js`. Modello: `games/briscola/`.

## Comandi

```sh
npm test          # prove (node:test)
npm run build     # pagine in dist/
npm run e2e:hub   # TV e telefoni simulati in Chromium, screenshot in tools/e2e/out/
npm run e2e:giochi # ogni gioco acceso, dal menu alla partita con TV, telefoni e computer
npm run dev       # sito in locale su http://127.0.0.1:8787
```
