# Protocollo comune delle prove · SimulatorHub

Data: 29/11/2026, riallineato all'uso domestico online (`docs/DECISIONI.md`). Si usa per le prove insieme all'utente a
casa (livelli L2–L3), per le registrazioni etichettate (milestone M3) e per le prove con altre persone da casa loro
(L5). Nasce dalle lacune misurate nel tennis (`MULTISPORT_AUDIT.md` §4.3): nessuna intenzione registrata, nessun
identificativo anonimo di sessione, modello del telefono assente, nessuna misura soggettiva, più cambi nello stesso
giorno, registri persi in spazi temporanei. Esiti e problemi di ogni prova vanno in `docs/VALIDAZIONE.md`.

## 1. Obiettivi

1. Misurare se il controllo **funziona** (riconoscimento, falsi positivi e negativi, latenza, calibrazione).
2. Misurare se il gioco **si capisce da soli**, senza nessuno che spieghi (tempo al primo gesto valido, tentativi prima
   di capire, errori corretti).
3. Misurare se il gioco **piace e dà controllo** (senso di controllo, divertimento, voglia di rigiocare).
4. Misurare se **il primo accesso** funziona a casa (dal sito al «Pronto»: QR, permessi, rete).
5. Confrontare i quattro giochi con le stesse regole, tenendo separate le metriche specifiche di ognuno.

Le osservazioni qualitative e le metriche quantitative si raccolgono e si riportano **separate**.

## 2. Tipi di prova

| Tipo | Livello | Chi | Come | Che cosa si raccoglie |
|---|---|---|---|---|
| Prova di funzione | L2 | l'utente con l'agente | una funzione nuova sul telefono dell'utente (es. abbinamento, riconnessione), con una scaletta di passi scritta dall'agente | esito di ogni passo, numeri del motion debugger, problemi |
| Registrazione etichettata | L2 → L3 | l'utente (poi altri telefoni) | prova guidata: lo schermo chiede gesti noti, 30 per gesto chiave | file JSON Lines scaricato con consenso |
| Prova di gioco | L2 | l'utente | partita completa con i 12 criteri della roadmap (§4) | esito per criterio, questionario §5 |
| Prova con altre persone | L5 | 3–5 persone per gioco, da casa loro | link al sito, scaletta scritta, nessun aiuto durante il primo accesso; videochiamata facoltativa solo se la persona la accetta | questionario, telemetria tecnica anonima con consenso, note della persona |

## 3. Partecipanti e privacy

| Gruppo | Chi | Perché |
|---|---|---|
| Principianti | mai giocato con il telefono come controller | primo utilizzo, tutorial |
| Praticanti del gioco | giocano davvero (ping pong, pickleball, golf, bowling) | credibilità del gesto |
| Mancini | almeno uno per gioco nelle prove L5 | riflessione della mano |
| Telefoni diversi | Android di fasce diverse, iPhone quando possibile | compatibilità (L3, L4) |

Numeri: per le registrazioni etichettate **30 gesti** per gesto chiave per ogni telefono e persona; per le prove con
altre persone almeno **3–5 persone per gioco**. Sono minimi pratici, non numeri statistici: i risultati si riportano
con gli intervalli di confidenza e con «pochi dati» quando serve.

Privacy:
- identificativo **anonimo di sessione** casuale nel campo `anonSid` (i campi `id` e `sessione` restano vietati da
  `sanitizeTelemetry`), fascia d'età dichiarata, mano dichiarata, esperienza (sì/no) nel gioco: niente nome, email,
  foto, video;
- telefono solo come classe aggregata («Android 15 · Chrome 142», frequenza misurata, fondo scala): niente
  identificativi del dispositivo;
- minori: solo con il consenso di un genitore e con un adulto presente; niente dati oltre la fascia d'età (regola dei 14
  anni da verificare con il consulente, `MULTISPORT_ARCHITECTURE.md` §10);
- i campioni grezzi dei sensori si registrano solo con **consenso esplicito** per quella registrazione; il file lo
  scarica chi gioca e lo condivide se vuole;
- i dati condivisi vanno in uno spazio **durevole** scelto dall'utente (non lo spazio temporaneo di una sessione di
  sviluppo: nel tennis i registri si sono persi così).

## 4. Preparazione

- Una sola variabile cambiata per sessione di prova (versione, soglia, modalità), annotata con la versione esatta dello
  schermo e della pagina del controller.
- Telefono: modello, sistema, browser e versione annotati come classe; frequenza misurata dal controller.
- Rete: annotare il percorso usato (stessa Wi-Fi diretta, TURN, rete mobile, ripiego) dal motion debugger.
- Schermo: computer o TV via HDMI; se TV, annotare se la modalità «gioco» è attiva (ritardo dello schermo).
- Sicurezza (decisione D3): spazio libero in metri indicato dal gioco, laccio da polso **raccomandato** (l'avviso
  compare sempre; chi non lo ha può continuare e lo si annota), niente persone, animali o oggetti fragili nel raggio del
  gesto; nelle prove L5 la scaletta lo ripete per iscritto.

## 5. Svolgimento (per persona, per gioco, ~15 minuti)

| Passo | Durata | Cosa si fa | Cosa si osserva (qualitativo) | Cosa si misura (quantitativo) |
|---|---|---|---|---|
| 1 Consenso | 1 min | consenso, fascia d'età, mano, esperienza | — | — |
| 2 Primo accesso | — | apre il sito sul computer, inquadra il QR, legge l'avviso di sicurezza, attiva i sensori | capisce cosa fare senza aiuto? dove si blocca? | tempo dal sito al «Pronto», passi ripetuti, errori di permesso o di rete |
| 3 Calibrazione | — | posa neutra + gesto di riferimento | capisce quando il sistema è pronto? | tempo di calibrazione, esito |
| 4 Tutorial | ≤ 60 s | dimostrazione + prova senza punteggio | tiene il telefono come mostrato? esegue il gesto richiesto? | tentativi prima del primo gesto valido |
| 5 Prova guidata | ~4 min | il gioco chiede gesti noti (etichette) | si stanca? trova il gesto scomodo? | richiamo, falsi positivi, falsi negativi, scarto di tempo per gesto richiesto |
| 6 Gioco libero | ~5 min | partita o sfida breve | il gioco interpreta come si aspetta? capisce perché è andato fuori o corto? corregge un errore? migliora? | errori per sessione, cadute, falsi trigger, latenza |
| 7 Interruzione | 1 min | spegne lo schermo del telefono e lo riaccende (prove di funzione e di gioco) | capisce che il gioco è in pausa e come riprendere? | tempo di ripresa, cicli |
| 8 Domande | 2 min | questionario §6 | commenti spontanei (trascritti senza nomi) | punteggi |

Osservazioni da annotare sempre (sì/no + nota): capisce come tenere il telefono; capisce quando il sistema è pronto;
esegue il gesto che il tutorial chiede; il gioco interpreta come si aspetta; riesce a correggere un errore; capisce
perché il colpo è andato fuori o corto; dopo alcuni minuti migliora; si stanca o trova il gesto scomodo; il controller
perde il collegamento; si vedono falsi trigger; ha usato il laccio.

## 6. Questionario breve (scala da 1 a 5)

1. «Il gioco faceva quello che volevo fare con il telefono» (senso di controllo).
2. «Capivo perché un colpo o un tiro era riuscito o no» (comprensione del feedback).
3. «Il gioco rispondeva subito al mio movimento» (risposta percepita).
4. «Tenere il telefono era comodo e sicuro» (ergonomia).
5. «Mi sono divertito» (divertimento).
6. «Vorrei rigiocare» (rigiocabilità) + comportamento: rigioca o no (conta più della risposta).
7. «È stato facile iniziare a giocare» (primo accesso).
8. Domanda aperta: «Cosa cambieresti?»

## 7. Registrazione ed etichette

- Ogni gesto richiesto nella prova guidata produce un'etichetta `{t, sport, gesto atteso, lato, intensità attesa}`; i
  `SensorFrame`, i `GestureCandidate` (accettati **e** rifiutati con motivo) e le `SportAction` della sessione si
  salvano in JSON Lines con l'identificativo anonimo, solo con consenso.
- Analisi con `packages/platform/src/replay.js` (`matchEvents`, `compareConfigs`): richiamo, precisione, scarto di
  tempo; ogni modifica alle soglie si valida rigiocando le stesse registrazioni prima di tornare dalle persone.
- Le registrazioni etichettate diventano prove di regressione (come `test/fixtures/campioni-reali-2026-10-28.mjs`): solo
  numeri, nessun dato personale.

## 8. Metriche comuni

| Metrica | Definizione | Come |
|---|---|---|
| Riconoscimento corretto | gesti richiesti riconosciuti come quel gesto / gesti richiesti | replay etichettato |
| Falsi positivi | azioni senza un gesto richiesto entro la tolleranza / minuto di gioco | replay + osservazione |
| Falsi negativi | gesti richiesti senza azione / gesti richiesti | replay |
| Scarto di tempo | istante dell'azione − istante atteso (mediana, p90) | replay |
| Tempo di primo accesso | dal sito al «Pronto» | telemetria tecnica (con consenso) o cronometro |
| Tempo di calibrazione | dall'abbinamento al «Pronto» | telemetria |
| Risposta percepita | domanda 3 | questionario |
| Latenza misurata | T0 → T3/T6 (`MOTION_CONTROLLER_SPEC.md` §7): mediana, p90, p95, peggiore, per percorso di rete | telemetria |
| Variabilità tra persone | dispersione per persona delle metriche sopra | analisi per persona |
| Tentativi prima di capire il gesto | tentativi nella prova senza punteggio | osservazione + telemetria |
| Errori per sessione | errori di gioco dovuti al controllo (non alla strategia) | telemetria + osservazione |
| Sessioni complete | sessioni finite senza interruzioni / sessioni iniziate | telemetria |
| Gradimento e controllo | domande 1, 5, 6 | questionario |

## 9. Metriche specifiche per gioco

| Gioco | Metriche |
|---|---|
| Tennis tavolo | scambi per punto, % di colpi corti riconosciuti, % dritto/rovescio corretti, % faccia aperta/chiusa come richiesta, gesti doppi entro 250 ms, falsi trigger in preparazione |
| Pickleball | % dink/drive distinti come richiesto, controllo della profondità (scarto dal bersaglio), falli di kitchen voluti/non voluti, servizi validi, rispetto dei due rimbalzi |
| Golf | swing riconosciuti/annullati, ripetibilità (dispersione di distanza e direzione per lo stesso gesto), relazione faccia → direzione, swing saturi, tempo address → tiro |
| Bowling | tiri riconosciuti/annullati, ripetibilità della linea e della velocità, effetto voluto contro ottenuto, doppi trigger, punteggio medio per partita |

I numeri obiettivo si fissano **dopo** la prima misura (baseline di M3), non prima.

## 10. Rapporto di una prova

Ogni prova produce una riga nel diario di `docs/VALIDAZIONE.md` (data, livello, che cosa, esito, problemi, commit) e,
per le prove di gioco e con altre persone, un breve rapporto con: versione, telefoni e browser, percorsi di rete,
metriche (§8–9) con i numeri, osservazioni separate dai numeri, problemi trovati, che cosa resta da verificare.
