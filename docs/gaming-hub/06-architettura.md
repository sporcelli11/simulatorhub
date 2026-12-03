# Tavolata · architettura

Fonti: `01-audit.md` (che cosa c'era), `ricerca/fattibilita-tecnica.md` (che cosa è possibile, con i riferimenti).
**Fatto** = nel repository con prove automatiche; **previsto** = progettato, non costruito.

## 1. Quadro

```
 telefono (mano)  ─┐                         ┌─ games/<gioco>/rules.js   regole pure
 telefono (mano)  ─┼─ WebSocket ─ TAVOLO ────┼─ games/<gioco>/bot.js     computer (vede solo la sua vista)
 TV (tavolo)      ─┘   (autorevole)          └─ packages/engine          seme, mazzi, registro delle mosse
                         │
                         └─ dove gira: Durable Object «Table» (online) · server di sviluppo (prove)
                                       · previsti: browser (da soli, senza rete) · programma di casa (senza Internet)
```

Un **tavolo** è l'unico posto dove vive lo stato completo della partita. Ogni collegamento riceve **solo la propria
vista**: `view(stato, posto)` per un telefono, `view(stato, null)` per la TV. Le carte coperte non lasciano mai il
tavolo, quindi non possono essere lette né dal browser di un altro giocatore né dalla TV.

## 2. Moduli (fatti)

| Modulo | Compito | Prove |
|---|---|---|
| `packages/engine/src/rng.js` | seme di 128 bit dal generatore sicuro, sequenza riproducibile, mescolata | `test/engine` |
| `packages/engine/src/cards.js` | mazzo da 40 e da 52, nomi delle carte | `test/engine` |
| `packages/engine/src/match.js` | contratto del gioco, partita, registro mosse, salvataggio, `replay` | `test/engine`, `test/games` |
| `games/<id>/rules.js` | regole: `setup · legal · apply · view · status`, varianti in `options` | `test/games` |
| `games/<id>/bot.js` | computer, tre livelli | `test/games` |
| `games/<id>/ui.js` | disegno di tavolo e mano; nessuna regola | prova nel browser |
| `services/table/src/table.js` | salotto, capotavola, posti, turni del computer, viste per collegamento | `test/table` |
| `services/table/src/durable.js` | Durable Object: storage, WebSocket in hibernation, un allarme per computer e scadenza | `test/table` (ambiente finto) |
| `apps/hub` | catalogo, salotto, TV, telefono | `npm run e2e:hub` (Chromium) |

**Aggiungere un gioco** = una cartella `games/<id>/` con regole, prove, interfaccia (ed eventuale computer), una riga
in `games/index.js` e una in `games/catalog.js`. Il tavolo, la rete, il salotto e l'hub non cambiano.

Regole del contratto: lo stato è solo dati JSON; `apply` non modifica lo stato ricevuto; il caso entra solo dal seme
(i giochi con dadi salvano lo stato del generatore); `view` è l'unico punto dove si decide che cosa è segreto, e ha
prove dedicate che cercano le carte altrui nella vista serializzata.

## 3. Scelte e alternative

| Scelta | Perché | Costo | Alternativa scartata |
|---|---|---|---|
| Stato sul server anche nella stessa stanza | una sola via per Party e Online; la TV non possiede segreti; funziona su ogni rete | serve Internet per collegarsi | TV come host via WebRTC (vecchio progetto): la TV vedrebbe tutte le mani, niente online, problemi di rete |
| WebSocket verso un Durable Object per tavolo | già in uso per l'abbinamento; stato coerente senza database; costo quasi nullo a riposo | legame con Cloudflare | server proprio o servizi realtime: più costo e gestione per lo stesso risultato |
| Stato completo a ogni cambiamento (non differenze) | semplice e robusto alle riconnessioni; gli stati sono piccoli | più traffico: da rivedere per giochi grandi | differenze: complessità non ancora giustificata |
| Regole pure in JavaScript senza dipendenze | girano uguali in Worker, Node e browser; facili da provare | disciplina | motori generici esterni: dipendenza pesante per giochi molto diversi |
| Ospite con chiave sul telefono | si gioca in dieci secondi e si ritrova il posto | identità legata al dispositivo | account obbligatorio: ostacolo |
| Niente three.js nell'hub | tavoli e carte sono 2D; il pacchetto resta piccolo | | 3D decorativo |

## 4. Portare il tavolo sulla TV

1. **Fatto**: qualunque browser grande (computer in HDMI, browser di TV recenti, tablet) apre il sito e mostra
   codice e QR. La pagina TV è passiva: solo un WebSocket.
2. **Previsto**: indirizzo breve per la TV e codice digitabile col telecomando; prova su TV vere (i browser Samsung e
   LG del 2021-2024 sono fermi a Chromium 94-108: il CSS dell'hub è scritto per loro, **non ancora provato**).
3. **Previsto, da misurare**: Google Cast con ricevitore proprio (non funziona da iPhone via web; il ricevitore può
   essere chiuso dopo qualche minuto senza video). Mirroring e AirPlay solo come guida: il telefono che fa mirroring
   mostrerebbe la propria mano.
4. Senza TV: tablet o telefono al centro; passaggio di un solo telefono per i giochi senza carte coperte.

## 5. «Senza Internet»: che cosa si può promettere

Una pagina web non può fare da server né trovare da sola i telefoni vicini. Quindi, onestamente:

| Fase | Promessa | Stato |
|---|---|---|
| 1 | Serve Internet per collegarsi e durante la partita; se cade, si rientra da soli al proprio posto | fatto (rientro provato nel browser) |
| 2 | Da soli contro il computer senza rete (app installabile, motore nel browser) | previsto |
| 3 | Nella stessa stanza senza Internet: un piccolo programma sul computer di casa che fa da tavolo (lo stesso codice del server di sviluppo) | previsto: **DECISIONE**, contraddice «niente da installare» |

## 6. Online, account, classifiche (previsti)

- **Stanze private**: sono già i tavoli di oggi; mancano condivisione del link, tempo di mossa (allarme del Durable
  Object), sostituzione con il computer di chi sparisce.
- **Abbinamento**: un Durable Object «sala d'attesa» per gioco e variante che riempie i tavoli.
- **Account**: ospite subito; poi accesso con codice via email, Google e passkey (Better Auth su Workers + D1).
  Apple (99 $ l'anno) e password dopo. Età minima e trattamento dei dati vanno decisi con un legale prima di aprire
  gli account: il prodotto è usato anche da minorenni.
- **Classifiche**: solo partite online classificate, giocate su server con registro delle mosse; le partite in
  casa e quelle private non contano. Punteggio per gioco; la collusione tra compagni non si può eliminare, quindi
  classificate solo uno contro uno o a coppie formate a caso.
- **Dati**: D1 per profili, risultati, classifiche; lo stato delle partite resta nei tavoli.

## 7. Sicurezza e correttezza

Fatto: mescolata sul tavolo da seme sicuro; ogni mossa è confrontata con le mosse valide prima di essere applicata;
vista ridotta per collegamento; chiave dell'ospite salvata solo come impronta; limite di collegamenti e di dimensione
dei messaggi; solo le pagine del sito possono aprire tavoli; registro delle mosse e `replay` per ricontrollare un
risultato. Previsto: limite di frequenza per indirizzo, pubblicazione dell'impronta del seme a inizio partita e del
seme a fine partita (chiunque può verificare che il mazzo non sia stato cambiato), segnalazioni.

## 8. Debiti noti

- Il codice del tavolo (5 lettere, 24⁵ ≈ 8 milioni) si può indovinare: bene in casa, da rinforzare per l'online.
- Lo stato completo è riscritto nello storage a ogni mossa: da ottimizzare per le partite lunghe.
- Il vecchio codice sportivo (`apps/screen`, `apps/controller`, `packages/platform|net|protocol`, three.js) è ancora
  nel repository e nella build: va archiviato su un ramo e tolto dall'albero quando l'utente conferma.
- Nessuna prova su dispositivi veri del nuovo hub.
