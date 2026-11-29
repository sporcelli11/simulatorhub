# Roadmap · SimulatorHub

Data: 29/11/2026, riallineata alla piattaforma web domestica (`docs/DECISIONI.md`). Niente stime di durata arbitrarie:
le milestone hanno **criteri di completamento** e un **livello di validazione** (`docs/VALIDAZIONE.md`), non date. La
dimensione dei lavori è nel backlog (`MULTISPORT_BACKLOG.md`, taglie relative S/M/L/XL). Vincoli: al più due agenti di
sviluppo insieme; una sola variabile cambiata per sessione di prova; nessuna milestone è chiusa da una prova in sviluppo
se chiede una prova sul telefono (decisione D6).

## 1. Milestone

| Milestone | Obiettivo | Uscita | Criterio di completamento | Livello richiesto | Stato |
|---|---|---|---|---|---|
| **M0 · Fondamenta** | progetto separato, base comune, documenti | `packages/platform/` (contratti, riferimenti, 3 primitive, sessione, parametri, replay), documenti, decisioni, registro di validazione | prove verdi; dati veri come riferimento; documenti senza riferimenti a fiera, stand o app | L0 | **fatto** (29/11): 55 prove |
| **M1 · Il controller parla** | telefono e computer collegati in casa | monorepo, protocollo v1, segnalazione locale, WebRTC, pagina del controller, schermo minimo, motion debugger | MS-V-01: il telefono dell'utente si abbina con il QR, i sensori partono, assi e segno rilevati, frequenza e latenza misurate, schermo spento e Wi-Fi persa gestiti senza QR nuovo | **L2** | **fatto** (29/11): due prove sul telefono dell'utente, vedi `docs/VALIDAZIONE.md` |
| **M2 · Online** | lo stesso dal sito pubblico | hosting HTTPS, segnalazione online, TURN, ripiego WebSocket, diagnosi del percorso, baseline di latenza, CI | MS-V-02: funziona da casa dal sito, con il telefono sulla Wi-Fi e su rete mobile; latenze per percorso registrate | **L2** | in parte (29/11): sito e abbinamento online su Cloudflare; mancano TURN, ripiego e prova da rete mobile |
| **M3 · Dati etichettati** | tarare con misure | primitive proposte, registrazione con consenso, prova guidata, replay lab, dataset del telefono dell'utente, ripetibilità dello swing a 60 Hz | 30 gesti etichettati per gesto chiave dei 4 giochi sul telefono dell'utente; baseline di richiamo, falsi positivi, scarto di tempo; scelta del primo gioco registrata | **L2** | da fare |
| **M4 · Primo gioco** | un gioco giocabile da casa | nucleo dello schermo, registro dei giochi, il gioco scelto | i 12 criteri comuni (§4) e quelli del GDD | **L2** | da fare |
| **M5 · Altri giochi** | gli altri tre, al più due insieme | tre giochi | criteri §4 per ognuno; nessuna regressione degli altri | **L2** (+ L3 dove possibile) | da fare |
| **M6 · Apertura pubblica** | sito aperto a tutti | privacy e consenso, testi di sicurezza comuni, hub pubblico, monitoraggio anonimo, bilanci di prestazioni, prove con altre persone | rapporto delle prove L5; informativa approvata; solo giochi `pronto` visibili | **L5** (+ L3) | da fare |
| **M7 · Evoluzione** | solo dopo l'apertura | account facoltativi, gioco in due sullo stesso schermo, sfide a distanza, classifiche, nuovi giochi | decisione dell'utente | — | non iniziata |

**iPhone (L4)** non è una milestone: resta un filone aperto in parallelo (MS-P3-09 e punti I1–I9 di
`docs/VALIDAZIONE.md`). Finché non c'è un dispositivo, il sito dichiara iPhone «in prova» e la pagina «Prova sensori»
raccoglie, con consenso, i risultati di chi ne ha uno.

## 2. Dipendenze

```mermaid
flowchart TB
  classDef fatto fill:#dde6f3,stroke:#3a5f95,color:#1a1a1a
  classDef dafare fill:#f6ead2,stroke:#a07a2a,color:#1a1a1a
  classDef utente fill:#f3dede,stroke:#954a4a,color:#1a1a1a
  M0[M0 Fondamenta<br/>platform v1, documenti]:::fatto --> W1[Monorepo e HTTPS<br/>in sviluppo]:::dafare
  M0 --> P1[Protocollo v1<br/>frame binario]:::dafare
  P1 --> N1[Segnalazione locale]:::dafare --> N2[WebRTC ctl + fast]:::dafare
  W1 --> CTL[Pagina del controller<br/>assi e segno rilevati]:::dafare
  N2 --> CTL
  CTL --> SCR[Schermo minimo<br/>motion debugger]:::dafare
  SCR --> V1{{MS-V-01<br/>prova insieme a casa L2}}:::utente
  D1{{MS-D-01<br/>hosting, TURN, account}}:::utente --> M2[M2 Online<br/>hosting, segnalazione, TURN]:::dafare
  V1 --> M2
  M2 --> V2{{MS-V-02<br/>prova online L2}}:::utente
  V1 --> M3[M3 Dati etichettati<br/>registrazione con consenso]:::dafare
  M3 --> SCELTA{{Scelta del primo gioco<br/>con i numeri}}:::utente
  V2 --> M4[M4 Primo gioco]:::dafare
  SCELTA --> M4
  M4 --> M5[M5 Altri giochi]:::dafare
  M5 --> M6[M6 Apertura pubblica<br/>privacy, prove L5]:::dafare
  M6 --> M7[M7 Evoluzione]:::dafare
  LAT[Baseline di latenza<br/>per percorso] --> TT[Prerequisito del<br/>tennis tavolo]
  R60[Ripetibilità dello swing<br/>a 60 Hz] --> GO[Prerequisito del golf]
  R60 -. se insufficiente .-> GATE{{Porta di decisione<br/>app nativa}}:::utente
  IOS[Filone iPhone L4<br/>in attesa di dispositivo]:::utente -.-> M6
  class LAT,TT,R60,GO dafare
```

Legenda: blu **fatto**, ocra **da fare**, rosso **decisione o prova dell'utente**.

## 3. Prove insieme all'utente (scaletta)

| Prova | Quando | Che cosa serve all'utente | Che cosa si registra |
|---|---|---|---|
| MS-V-01 · prima prova in casa | fine di M1 | computer e telefono sulla stessa Wi-Fi; 15 minuti | esito di ogni passo, frequenza, latenza, assi e segno rilevati, problemi |
| MS-V-02 · prova online | fine di M2 | lo stesso, poi il telefono su rete mobile | percorso di rete, latenze per percorso, cadute |
| Registrazioni etichettate | M3 | 4 sessioni brevi (una per gioco) con la prova guidata | file scaricati (con consenso), metriche per gesto |
| Prova del primo gioco | M4 | una partita completa, schermo spento e ripresa | criteri §4 con l'esito di ognuno |
| Prove con altre persone | M6 | 3–5 persone da casa loro (protocollo a distanza) | `PLAYTEST_PROTOCOL.md` |

## 4. Criteri di accettazione comuni di un gioco

Un gioco non è pronto perché la scena si apre. Ogni gioco dimostra, con prove automatiche **e** una sessione con il
telefono dell'utente (L2), poi con altre persone (L5):

1. abbinamento completato con il flusso unico (QR o codice → telefono → gioco e ruolo mostrati);
2. avviso di sicurezza (laccio raccomandato, spazio) mostrato, mai bloccante;
3. calibrazione guidata (comune + gioco) entro il tempo obiettivo del gioco;
4. sensori attivi e dati validi (frequenza misurata, assi e segno rilevati per quella piattaforma);
5. movimento riconosciuto, con candidati e motivi visibili nel motion debugger;
6. azione coerente con il movimento (replay etichettato: richiamo e falsi positivi entro le soglie fissate dopo la
   baseline di M3: **i numeri si fissano dopo la misura**, non prima);
7. feedback chiaro sullo schermo e sul telefono (mai solo vibrazione);
8. nessun falso trigger sistematico (prova con movimenti accidentali registrati);
9. sessione giocabile completa (inizio → fine partita/sfida → rigioca);
10. riconnessione (schermo spento, rete persa, ritorno) senza cicli e con l'azione interrotta decisa dal gioco;
11. prove automatiche verdi (del gioco e della piattaforma) e nessuna regressione degli altri giochi;
12. prestazioni misurate sullo schermo di riferimento (fotogrammi al secondo, peso scaricato, tempo di caricamento) e
    comportamento dichiarato con il percorso di rete più lento ammesso dal gioco (`needs.latency`).

## 5. Che cosa è indispensabile per l'apertura pubblica e che cosa si rimanda

| Indispensabile | Rimandabile |
|---|---|
| abbinamento semplice con QR o codice, senza account | account, progressi su più dispositivi |
| riconnessione automatica, nessun ciclo | gioco in due sullo stesso schermo |
| calibrazione ≤ 10 s senza blocchi | profili avanzati, statistiche lunghe |
| tutorial ≤ 60 s con prova senza punteggio | cosmetici, progressioni |
| gesti v1 riconosciuti in modo spiegabile | gesti avanzati (sidespin, servizi con effetto, hook fini) |
| avvisi di sicurezza chiari e non bloccanti | — |
| informativa privacy, consenso per telemetria e registrazioni | analisi avanzate |
| funzionamento verificato su Android (L2, L3) | iPhone verificato (L4) quando c'è un dispositivo: fino ad allora «in prova» |
| percorso di rete diagnosticato e spiegato | sfide a distanza, classifiche, tornei |
