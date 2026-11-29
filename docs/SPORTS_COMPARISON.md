# Confronto tra i giochi: stesso telefono, linguaggi di movimento diversi

Data: 29/11/2026. Stato: analisi di progetto per la piattaforma web domestica (decisioni in `docs/DECISIONI.md`). La
colonna del tennis è un **riferimento con dati veri** preso dal simulatore di tennis (progetto separato, non fa parte di
SimulatorHub); le colonne dei quattro giochi sono **proposte** dei documenti di game design. Etichette: [M] misurato nel
tennis, [U]/[S] fonte esterna, [I] ipotesi di progetto da verificare, [DA MISURARE].

## 1. Matrice del movimento

| Dimensione | Tennis (riferimento esterno) | Tennis tavolo | Pickleball | Golf | Bowling |
|---|---|---|---|---|---|
| Postura iniziale | in piedi, di fronte allo schermo, telefono davanti | in piedi vicino allo schermo, telefono all'altezza del busto | in piedi, posizione di prontezza | address: busto inclinato, telefono verso il basso tra le mani | in piedi, telefono all'altezza del busto o braccio rilassato |
| Impugnatura | «racchetta» (telefono in verticale nel pugno) | stretta di mano: schermo = faccia del dritto, dalla parte del palmo (rischio di tocchi sullo schermo: domanda aperta) | paddle nel pugno, schermo = faccia del dritto | due mani come la mazza, base verso la palla, schermo verso il bersaglio | una mano come la palla, schermo in avanti nel punto basso |
| Ampiezza del movimento | ampia (braccio intero) | piccola (polso e avambraccio) | da piccola (dink) a media (drive) | ampia (mezzo swing di base, pieno solo in modalità immersiva) | ampia ma lenta (pendolo del braccio) |
| Velocità tipica del gesto | picchi 383–1.869 °/s nei 6 colpi veri del 28/10 (un solo giocatore) [M] | rapida e breve (80–150 ms) [I, DA MISURARE] | lenta nel dink, rapida nel drive [I] | molto alta nel downswing, possibile saturazione del giroscopio [I] | bassa-media, picco nell'oscillazione in avanti [I] |
| Importanza dell'orientamento | bassa (direzione dalla cima ±58°, inaffidabile) [M] | alta: apertura della faccia = top spin / push | media: faccia aperta = drop/lob | **molto alta**: faccia all'impatto | media: rotazione del polso = effetto |
| Importanza della direzione | media (dal tempo) | alta | media | alta | alta |
| Importanza del timing | alta (finestra d'impatto) | **molto alta** | alta (volée), media (dink) | media (ritmo dello swing) | media (istante del rilascio) |
| Rotazione | spin dal tipo di colpo | spin centrale nel gioco | poco spin | spin dalla mazza e dalla faccia | effetto (hook) centrale |
| Numero di gesti principali (v1) | 6 tipi + servizio | 2 lati × intensità × faccia | 2 lati × intensità + servizio dal basso | 1 swing (+ putt) | 1 tiro |
| Fasi del gesto | preparazione, colpo, rientro | preparazione, colpo | preparazione, colpo; servizio ad arco | address, takeaway, backswing, transizione, downswing, impatto, follow-through, finish | posizione, preparazione, backswing, apice, avanti, rilascio virtuale, follow-through |
| Tempo di reazione richiesto | 0,6–1,2 s tra i colpi [I] | il più breve: palla che attraversa il tavolo in pochi decimi di secondo [I] | ~0,2 s negli scambi veloci a rete [S], lungo nei dink | nessuno (a ritmo proprio) | nessuno (a ritmo proprio) |
| Tolleranza al rumore | media | bassa (gesti piccoli vicini al tremolio) | media | media (gesto grande) ma bassa sulla faccia | alta sul pendolo, bassa sull'effetto |
| Complessità della calibrazione | rapida + giocando | bassa (posa ≤ 3 s, poi calibrazione giocando) | bassa (posa pronta, colpi tipici imparati giocando) | **alta** (address, swing di prova, spazio, avviso di sicurezza) | media (posa, oscillazione di prova) |
| Rischio di falsi positivi | alto (preparazione letta come colpo, 5 episodi) [M] | **molto alto** (gesti corti e ravvicinati) | alto (tocco contro preparazione) | medio (prove di swing, «waggle») | medio (oscillazioni di prova, doppio trigger) |
| Complessità della fisica | media (arcade, senza Magnus) | alta (spin forte, rimbalzo con attrito) | media | media (volo con portanza, rotolamento) | **alta** (birilli: urti tra corpi rigidi) |
| Sensibilità alla latenza | alta | **la più alta** | alta (volée) | bassa | bassa |
| Spazio necessario in casa | — | piccolo | piccolo-medio | **il più grande** (modalità compatta di base) | medio (braccio teso in avanti e indietro) |
| Rischio ergonomico e di sicurezza | basso | basso | basso | **alto** (telefono che sfugge, oggetti e persone vicini) | alto (tentazione di lanciare il telefono) |

Perché condividere l'infrastruttura **senza** appiattire i giochi: tutte le colonne usano gli stessi sensori, lo stesso
collegamento, gli stessi riferimenti e la stessa calibrazione comune; ma la grandezza che conta, il momento che decide e
il rischio cambiano da gioco a gioco. Una «gesture unica» per tutti produrrebbe un tennis tavolo impreciso, un golf
pericoloso e un bowling casuale.

## 2. Una stessa grandezza, significati diversi

| Grandezza grezza | Tennis (rif.) | Tennis tavolo | Pickleball | Golf | Bowling |
|---|---|---|---|---|---|
| Picco di ‖ω‖ | istante dell'impatto e forza | istante e intensità (blocco ↔ drive) | intensità (dink ↔ drive) insieme all'ampiezza | velocità della testa stimata (× leva) | velocità della palla stimata (× braccio) |
| Verso di ω attorno alla verticale | dritto o rovescio | uno di due indizi del lato (l'altro: la faccia che avanza); in disaccordo decide la palla | **non usato per il lato**: con la presa nel pugno non è leggibile (audit del tennis), il lato viene dalla palla | direzione dello swing (percorso, debole) | deviazione del piano del pendolo |
| Normale dello schermo | piatto (poco affidabile) [M] | apertura della faccia → spin | apertura → alzata | faccia della mazza (con la rotazione sul manico) | — |
| Rotazione sull'asse lungo | misurata e non usata | spin laterale (rimandato) | — | apertura/chiusura della faccia | effetto (giri e asse) |
| Inversione del verso | rientro della mano | fine della carica | fine del caricamento del servizio | fine del backswing | apice del pendolo |
| Pausa | posa neutra della calibrazione | posa neutra | profondità (orientamento mantenuto) | address | posizione iniziale |

## 3. Tassonomia delle primitive (ingressi, non colpi)

«—» = non usata; «v2» = rimandata. Gli ID rimandano a `MULTISPORT_BACKLOG.md`.

| Primitiva | Stato | Tennis tavolo | Pickleball | Golf | Bowling |
|---|---|---|---|---|---|
| `still` (pausa intenzionale, posa neutra) | FATTO | calibrazione, ricalibrazione passiva | posa pronta, inizio del servizio | address, finish | posa iniziale di ogni tiro |
| `angular-peak` (accelerazione rapida e decelerazione) | FATTO | colpo e istante dell'impatto | ogni colpo e impatto del servizio | controllo del downswing, impatto di riserva se satura | solo diagnostica |
| `reversal` (inversione di direzione) | FATTO | fine della carica (separa preparazione e colpo) | fine del caricamento del servizio dal basso | cima del backswing | apice del backswing |
| `orientation-hold` (orientamento mantenuto) | PROPOSTA (MS-P2-03) | — | profondità (kitchen) | base in basso all'address | — |
| `wrist-roll` (rotazione del polso) | PROPOSTA (MS-P2-04) | v2 (sidespin, flick) | — | faccia all'impatto | effetto |
| `pendulum` (movimento pendolare) | PROPOSTA (MS-P2-05, asse come parametro) | — | v2 (servizio dal basso) | putt (asse avanti-indietro) | angolo del braccio, passaggio dalla verticale |
| `swing-sequence` (backswing/downswing) | PROPOSTA (MS-P2-06) | — | — | macchina a stati dello swing | — |
| `release` (rilascio virtuale) | PROPOSTA (MS-P2-07) | — | — | — | rilascio |
| `short-linear` (movimento lineare breve) | PROPOSTA (MS-P2-08) | v2 (rete di sicurezza per spinta e blocco) | — | — | — |
| `long-linear` (movimento lineare ampio) | PROPOSTA (MS-P2-08) | — | — | — | — |

Aiuto trasversale chiesto da tennis tavolo e pickleball: orientamento al picco nei dati di `angular-peak` (MS-P2-10).
Ogni gioco combina le primitive nel suo adattatore; nessuna primitiva conosce il nome di un colpo.

## 4. Matrice di priorità (uso domestico online)

Punteggi da 1 a 5 (**5 = più favorevole**); valori [I] di progetto basati sull'audit e sulla ricerca, da rivedere con le
registrazioni etichettate (milestone M3 della roadmap). Rispetto alla prima versione: tolti «riuso del codice del
tennis» (SimulatorHub non importa il tennis) e «potenziale per eventi e postazioni» (decisione D7); aggiunti «copertura
della piattaforma» e «accessibilità per un pubblico ampio»; la compatibilità con i sensori è valutata **solo a 60 Hz**
(decisione D5).

| Criterio | Tennis tavolo | Pickleball | Golf | Bowling | Motivazione |
|---|---|---|---|---|---|
| Compatibilità del gesto con i sensori a 60 Hz | 3 | 4 | 2 | 4 | TT: 6–9 campioni per colpo; golf: saturazione e quantizzazione (25° tra due campioni a 1.500 °/s) senza via d'uscita nativa; pendolo e colpi compatti ben dentro i limiti |
| Semplicità della calibrazione | 4 | 4 | 2 | 3 | golf: address, swing di prova, scelta della modalità e dello spazio |
| Ampiezza e spazio adatti a una stanza | 4 | 4 | 2 | 3 | golf pieno richiede spazio; bowling braccio intero ma lento |
| Insensibilità alla latenza (anche via TURN) | 1 | 2 | 5 | 5 | golf e bowling sono a ritmo proprio: funzionano anche quando la rete di casa non permette il percorso diretto |
| Semplicità della fisica | 2 | 3 | 3 | 2 | spin del TT; urti dei birilli |
| Facilità di un'esperienza divertente | 3 | 3 | 4 | 5 | generi di movimento collaudati per golf e bowling; il pickleball vive di sottigliezze (kitchen) |
| Copertura della piattaforma (primitive già fatte) | 4 | 4 | 2 | 2 | TT e pickleball poggiano su picco e inversione (fatti); golf e bowling chiedono `swing-sequence`, `pendulum`, `release`, `wrist-roll` |
| Basso rischio ergonomico | 4 | 4 | 1 | 2 | telefono che sfugge nello swing; tentazione di lanciare |
| Rapidità del primo prototipo | 3 | 3 | 3 | 3 | ogni gioco va scritto da zero; i sistemi nuovi (birilli, swing, spin) si compensano |
| Facilità di prova a casa con una persona | 3 | 3 | 4 | 5 | colpo singolo ripetibile ed etichettabile (golf, bowling) contro scambi |
| Accessibilità per un pubblico ampio | 3 | 4 | 3 | 5 | il bowling si capisce al primo tiro a ogni età; il TT chiede riflessi; il golf chiede spazio |
| **Totale (su 55)** | **34** | **38** | **31** | **39** | |

Letture che i totali nascondono:

- **Tennis tavolo: semplice da avviare, difficile da rendere preciso.** È il gioco più sensibile alla latenza e ai falsi
  positivi, con gesti di 6–9 campioni; online peggiora se la rete di casa costringe al TURN. Va fatto dopo aver misurato
  la latenza fine a fine in casa e il riconoscimento dei gesti corti.
- **Golf: nuova calibrazione, macchina a stati nuova e il limite dei 60 Hz** (senza app nativa: la porta di decisione di
  `docs/DECISIONI.md` si apre solo se la ripetibilità misurata dello swing resta sotto la soglia), e il rischio di
  sicurezza più alto in casa. Ottimo per le prove (swing singoli etichettabili).
- **Pickleball: il più vicino al tennis come linguaggio**, ma qui va scritto da zero; la sua identità dipende dalla
  kitchen, che va resa giocabile senza misurare il corpo (profondità scelta inclinando il telefono, inerzia simulata).
- **Lato del colpo (dritto o rovescio)**: nel tennis, con il telefono dritto nel pugno, il lato dal gesto era giusto
  nell'83% dei colpi anche con gli assi corretti [M]. Il tennis tavolo vota tra due indizi, il pickleball prende il lato
  dalla palla. Va misurato con le registrazioni (MS-P3-11) prima di scegliere.
- **Bowling: il più adatto a validare la piattaforma e il più accessibile** (primitive nuove `still`, `reversal`,
  `pendulum`, `release`, insensibile alla latenza, etichette facili), con due rischi: la fisica dei birilli e la sicurezza
  del gesto di rilascio (avviso del laccio, rilascio sempre virtuale).

### 4.1 Raccomandazione sull'ordine (da confermare con i dati)

Non si dichiara in anticipo il primo gioco (decisione E6). Proposta: con la pagina del controller e la prova guidata,
l'utente registra a casa con il suo telefono (L2) **30 gesti etichettati** per ognuno dei gesti chiave dei quattro giochi
(dritto e rovescio corti del tennis tavolo; dink e drive del pickleball; mezzo swing del golf; pendolo e rilascio del
bowling); si rigiocano nel replay lab. Il primo gioco è quello che, con sicurezza accettabile, ottiene il miglior
compromesso tra richiamo, falsi positivi e ripetibilità. **Ipotesi di partenza** [I]: **bowling** come primo gioco
(banco di prova della piattaforma, giocabile anche con una rete lenta, il più accessibile) e **pickleball** subito dopo
come primo gioco «veloce». Le prove con altre persone (L5) confermano o correggono prima dell'apertura pubblica. La
decisione spetta all'utente con i numeri (`MULTISPORT_ROADMAP.md` §3).

## 5. Sintesi delle risposte di game design

| Domanda | Tennis tavolo | Pickleball | Golf | Bowling |
|---|---|---|---|---|
| Gesto principale | colpo corto di polso (dritto/rovescio) | colpo compatto con intensità variabile | swing con impatto virtuale | pendolo con rilascio virtuale |
| Feature per gesto, direzione, intensità | picco, durata, ampiezza; verso attorno alla verticale; normale della faccia; tempo | picco + ampiezza + durata; verso; faccia; orientamento mantenuto (profondità) | angolo del backswing, ritmo, velocità angolare (con riserva per la saturazione), rotazione sul manico, istante del ritorno all'address | velocità angolare in avanti, istante del passaggio dal basso, deviazione del piano, rotazione del polso |
| Primitive condivise | §3 | §3 | §3 | §3 |
| Azioni specifiche | top spin, push, blocco, drive | dink, drop, drive, volley, reset, servizio dal basso | swing per bastone, putt | tiro con velocità, linea ed effetto |
| Regole essenziali | 11 punti, 2 di scarto, servizio ogni 2 punti, let (ITTF) | kitchen, due rimbalzi, servizio dal basso in diagonale, side-out o rally scoring (USA Pickleball) | conteggio dei colpi, colpo e distanza (Rules of Golf 2023) | 10 frame, strike, spare, 10° frame (USBC) |
| Semplificazioni arcade | servizio semplificato, movimento automatico, game unico | movimento automatico con scelta della profondità, rally scoring per partite brevi | modalità compatta, aiuti di traiettoria, vento opzionale | niente foul fisico, olio semplificato |
| Prototipo minimo | scambio con il robot e la CPU, dritto/rovescio, direzione, punteggio a 11 | scambio, dink contro drive, kitchen e due rimbalzi | driving range con bersaglio | tiro con direzione, velocità, effetto, birilli e punteggio |
| Misura del divertimento e del controllo | `PLAYTEST_PROTOCOL.md` (senso di controllo, curva di apprendimento, rigiocate volontarie) | idem | idem | idem |

Dettagli, fonti delle regole e criteri di accettazione nei quattro documenti di game design.
