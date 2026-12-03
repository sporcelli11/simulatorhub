# SimulatorHub · prodotto, esperienza e architettura dei giochi

Documento di lavoro nato dal brief del 03/12/2026 («hub videoludico + giochi autonomi»). Sostituisce l'idea del
29/11 di un hub-pagina con i campi disegnati. Risposte dell'utente (03/12): primo gioco **bowling**, poi un secondo;
hub come **ambiente 3D esplorabile**; **casa ora**, locali in futuro; grafica **disegnata in codice**.

## 1. Visione

Due livelli, sempre distinti:
- **Il centro sportivo (hub)**: un luogo in 3D con un impianto per disciplina. Ci si sposta da un impianto all'altro e
  si entra. Poche parole, niente pannelli da applicazione.
- **I giochi**: entrando, il gioco prende tutto lo schermo e ha identità, menu, preparazione, partita, pausa,
  risultato suoi. Alla fine si torna al centro sportivo e se ne sceglie un altro, senza ricollegare il telefono.

Lo smartphone è il controller in entrambi i livelli: nell'hub si inclina per spostarsi e si fa un colpo per entrare.

## 2. Audit del 03/12 (prima del lavoro)

| Area | Stato | Decisione |
|---|---|---|
| Abbinamento, sensori, rilevazione degli assi, WebRTC, ripresa, Cloudflare | funziona, provato su telefono vero (L2) | si tiene |
| `packages/platform`, `protocol`, `net`, `services/signal` | provati | si tengono |
| Hub «pavimento con i campi» (29/11) | pagina con colonna e catalogo | **sostituito** dal centro sportivo 3D |
| Giochi | nessuno giocabile, solo documenti | bowling per primo, poi un secondo |
| Ciclo di vita dei giochi, cambio di contesto, rilascio delle risorse | assenti | **nuovo framework** (`apps/screen/src/framework/`) |
| Strumenti di prova e laboratorio | utili allo sviluppo | restano, dietro un link discreto |
| Sistema visivo del 29/11 (pavimento blu) | legato all'hub-pagina | restano i caratteri; colori dell'hub nuovi; ogni gioco ha i suoi |

## 3. Architettura dell'esperienza

```mermaid
flowchart LR
  A[Apri il sito] --> H[Centro sportivo<br/>scegli un impianto]
  H -- collega il telefono<br/>(una volta) --> H
  H -- entra --> V[Velo del gioco] --> T[Titolo del gioco<br/>modalità]
  T --> S[Preparazione<br/>presa, gesto, prova] --> P[Partita]
  P <--> Z[Pausa]
  P --> R[Risultato]
  R -- rigioca --> P
  R -- menu --> T
  T & Z & R -- torna al centro sportivo --> H
```

Schermate per gioco nell'MVP: **titolo con le modalità, preparazione, partita, pausa, risultato** (cinque, non dodici:
il tutorial sta nella preparazione; la configurazione sta nel titolo). Ogni gioco decide come disegnarle.

## 4. Ciclo di vita (framework, FATTO e provato)

`hub → loading → title → setup → playing ⇄ paused → results → exiting → hub` (+ `error`). Un solo gioco alla volta; si
torna all'hub solo dopo che il gioco ha rilasciato tutto. File: `framework/lifecycle.js` (stati), `framework/scope.js`
(ogni ascoltatore, timer, fotogramma e oggetto del gioco viene spento all'uscita), `framework/host.js` (carica il gioco
dal manifest, gli dà il contesto, lo rilascia; pausa di piattaforma se il telefono sparisce durante la partita).

Contratto di un gioco: `export default { async create(ctx) { …; return { dispose() {} } } }` con `ctx.el` (tutto lo
schermo), `ctx.scope`, `ctx.life` (setup/start/pause/resume/finish/menu/exit), `ctx.on('frame'|'cand'|'life')`,
`ctx.players()`, `ctx.focus()`, `ctx.phone(testo, vibrazione)`, `ctx.phase()`, `ctx.store`. Aggiungere una disciplina =
una cartella in `apps/screen/src/sports/<id>/` + una riga nel registro (`sports/index.js`) + un impianto in
`hub/hub3d.js`. L'hub non si riscrive.

## 5. Componenti

| Livello | Dove | Che cosa |
|---|---|---|
| Condivisi | `apps/shared/` | caratteri, pulsante, colori di base, aspetto dei giochi |
| Hub | `apps/screen/src/shell.js`, `hub/` | centro sportivo 3D, scelta, chip dei telefoni, QR |
| Framework dei giochi | `framework/`, `shared/` (ciclo a passo fisso, numeri con seme, punteggio a punti) | ciclo di vita, scope, host, velo |
| Del gioco | `sports/<id>/` | tutto il resto: scena, menu, regole, suoni, stile (CSS sotto `[data-game="<id>"]`) |

## 6. Mappa delle storie (MVP = P0)

| Attività | Compito | Storia | Accettazione | Ambito |
|---|---|---|---|---|
| Arrivare | capire che cos'è | Apro il sito e vedo un centro sportivo con gli impianti | senza leggere istruzioni so che posso scegliere una disciplina | P0 fatto |
| | collegare il telefono | Inquadro il codice e il telefono diventa il controller | dal codice a «pronto» senza aiuto; il codice sparisce quando sono collegato | P0 fatto (L2 il 29/11) |
| Scegliere | esplorare | Mi sposto tra gli impianti con frecce, clic o inclinando il telefono | la camera vola all'impianto; nome e stato sempre leggibili | P0 fatto (L1) |
| | entrare | Entro con Invio, clic o un colpo del telefono | velo del gioco, poi il titolo del gioco | P0 fatto (L1) |
| | impianti chiusi | Vedo quali discipline arriveranno | «In arrivo», nessun pulsante finto | P0 fatto |
| Giocare | prepararmi | Il gioco mi mostra presa e gesto e legge un tiro di prova | conferma del tiro letto; saltabile | P0 bowling |
| | partita | Gioco una partita completa | punteggio corretto, feedback a ogni tiro | P0 bowling |
| | pausa | Metto in pausa o il telefono si scollega | il gioco si ferma; riprendo io | P0 |
| Finire | risultato | Vedo punteggio e primato | rigioca, menu, centro sportivo | P0 bowling |
| Cambiare | altro gioco | Torno al centro sportivo e scelgo un altro impianto | telefono ancora collegato, niente ricarica | P0 (con il secondo gioco) |
| Recuperare | errori | Rete persa, schermo spento, ricarica della pagina, gioco che non si carica | ripresa automatica o messaggio con la soluzione; mai un vicolo cieco | P0 in parte (ricarica dentro un gioco: si torna all'hub) |
| Dopo | tornare | Ritrovo l'ultimo impianto usato e il mio primato | l'hub si apre sull'ultimo gioco | P0 fatto (ultimo gioco), P1 statistiche |

Fuori dall'MVP: profili, classifiche, più giocatori nella stessa partita, tutorial lunghi, modalità per locali (laccio
obbligatorio con conferma: prevista nel manifest `safety`, non costruita), suoni e musica (P1).

## 7. Direzione artistica

- **Hub**: giorno limpido, forme semplici a facce piane, colori pieni; ogni impianto ha una sagoma riconoscibile (il
  birillo gigante, il tendone con il tavolo, il campo con la rete, la collina con la bandiera) e il colore della sua
  disciplina. Interfaccia sopra la scena: nome enorme in Big Shoulders, un pulsante, due frecce. Movimento: un solo
  momento orchestrato all'apertura (dall'alto all'impianto), poi voli di camera di 0,85 s; movimento ridotto rispettato.
- **Passaggio hub → gioco**: tuffo di camera nell'impianto + velo circolare nel colore del gioco con il suo nome.
- **Giochi**: ognuno ha palette, luci e interfaccia proprie (bowling: sala calda, acero, bordeaux e menta). In comune
  restano i due caratteri e le regole di leggibilità (TV a tre metri, contrasto ≥ 4,5:1, pulsanti ≥ 44 px).

## 8. Problemi noti e prossimi passi

- Bowling e hub provati solo nel browser con telefono simulato o tastiera (L1): soglie del tiro da provare a casa (L2).
- Il secondo gioco è il tennis tavolo (03/12): il cambio di disciplina hub ↔ tennis tavolo ↔ bowling è provato nel browser (L1), non ancora con un telefono vero.
- Niente audio. Niente modalità per locali. iPhone non verificato. TURN assente (telefono su rete mobile).
