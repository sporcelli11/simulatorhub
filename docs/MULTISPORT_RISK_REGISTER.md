# Registro dei rischi · SimulatorHub

Data: 29/11/2026, riallineato alla piattaforma web domestica (`docs/DECISIONI.md`). Probabilità e impatto: A (alto), M
(medio), B (basso), stimati [I] salvo dove c'è una misura (le misure [M] vengono dal simulatore di tennis, progetto
separato). Responsabile: aree di `MULTISPORT_ARCHITECTURE.md` §12.1 (Orch, A controller, N rete, B–E giochi, U utente).
Ogni rischio ha un metodo di rilevamento misurabile. Tolti rispetto alla prima versione i rischi di fiera e stand
(decisione D7) e quelli legati al tennis.

## 1. Tecnici (sensori, segnale, rete)

| # | Rischio | P | I | Evidenza | Rilevamento | Mitigazione | Resp. |
|---|---|---|---|---|---|---|---|
| T1 | Sensori non uniformi tra dispositivi (rumore, fondo scala, buchi) | A | A | soglie del tennis tarate su un solo Android; buchi 100–300 ms nel 31% delle partite-telefono in fiera [M] | frequenza, buchi e saturazione per sessione nella telemetria tecnica (con consenso), per classe di dispositivo | strato `device` dei parametri; soglie relative al gesto tipico con minimi assoluti; matrice dei dispositivi (`MOTION_CONTROLLER_SPEC.md` §10) | A |
| T2 | Limiti delle API web mobili (60 Hz, niente sensori a pagina nascosta, permessi) | A | M | tetto a 60 Hz nei sorgenti di Chrome, Safari, Firefox [U] | frequenza misurata; stati «negato», «non sicuro», «niente movimento» | gesti progettati per 60 Hz; pausa immediata; permesso iOS nel tocco; porta di decisione per un'app nativa solo con misure (`docs/DECISIONI.md`) | A |
| T3 | **iPhone non verificabile** (permesso, ordine degli assi, segno, Wake Lock) | A | A | nessun iPhone disponibile; nel tennis un iPhone con il segno opposto [M, un episodio] | punti I1–I9 di `docs/VALIDAZIONE.md`; risultati della pagina «Prova sensori» | rilevazione automatica di ordine e segno (MS-A-01); iPhone dichiarato «in prova» fino a L4; feedback mai solo vibrazione | A, U |
| T4 | Frequenza variabile (pagina occupata, risparmio energetico, browser interni) | M | A | correlazione 0,87 tra tocchi sullo schermo e buchi [M] | intervallo p95, buchi > 2 periodi | blocco dei tocchi durante il gioco; primitive che annullano il gesto sul buco (`gap`); invito ad aprire il browser vero | A |
| T5 | **Rete di casa senza percorso diretto** (reti «ospiti» con isolamento dei client, router, telefono su rete mobile) | A | A (TT, PB) | [I]; nel tennis la LAN di fiera era controllata | percorso ICE scelto (locale, riflesso, TURN, ripiego) per sessione | TURN con credenziali a tempo; ripiego WebSocket; diagnosi del percorso con messaggio chiaro; `needs.latency` dei giochi | N |
| T6 | Latenza e jitter (Wi-Fi affollata, TURN lontano) | M | A (TT, PB) | p99 da 293 a 11 ms con le copie veloci, simulato [M] | percentili per sessione e per percorso | copie su canale non affidabile; orologio a RTT minimo; tempo vero del gesto; aiuti alla tempistica nei giochi veloci | N, B, C |
| T7 | Deriva dell'orientamento (niente magnetometro) | M | M (golf, bowling) | filtro con correzione solo da fermi [F] | errore dell'alto nel replay; deriva tra due address | riferimento relativo all'address di ogni tiro; ricalibrazione rapida della posa (2 s) | A, D, E |
| T8 | Saturazione del giroscopio e dell'accelerometro | A | A (golf) | accelerometro saturo nel 97% delle partite [M] | bit `SAT_GYRO`/`SAT_ACCEL` per campione con il fondo scala del dispositivo | decisioni sul giroscopio; stime di riserva da durata e angolo; modalità compatta; nessuna via d'uscita a 200 Hz (decisione D5): se la ripetibilità non basta si apre la porta di decisione | A, D |
| T9 | Calibrazione insufficiente o non rappresentativa | A | A | 143 °/s in calibrazione contro 1.005 °/s in gioco [M] | esito della calibrazione; scarto tra riferimento e gesti veri | riferimenti aggiornati dai gesti veri; nessun blocco; ricalibrazione rapida | A, B–E |
| T10 | Falsi positivi (preparazione letta come colpo, movimenti accidentali, persone che passano) | A | A | 5 episodi nel tennis [M] | candidati accettati e rifiutati con motivi; replay etichettato | isteresi, ampiezza, durata, pausa nello stesso verso; contesto della fase; prove con movimenti accidentali registrati | B–E |
| T11 | Gesti non riconosciuti (falsi negativi) | A | A | 13 colpi forti persi il 22/10 nel tennis [M] | richiamo nel replay etichettato | soglie relative; modalità semplificata; replay lab prima di ogni ritaratura | B–E |
| T12 | Differenze individuali (forza, ampiezza, stile, mancini, età) | A | M | dispersione del tempo per persona 127 ms [D] | metriche per persona nella prova guidata | `amplitude`, `sensitivity`; riflessione esplicita per la mano; riferimenti personali | B–E |
| T13 | Fisica poco credibile | M | A | — | prove di fisica (energia, simmetria, determinismo), impronte | passo fisso con accumulatore, eventi interpolati, rng con seme | B–E |
| T14 | Prestazioni insufficienti su computer modesti o portatili vecchi | M | M | — | fotogrammi al secondo e tempo di caricamento nella telemetria tecnica | livelli grafici; giochi caricati su richiesta; bilanci di peso (MS-W-06) | Orch |
| T15 | Perdita di sessione durante una partita | M | A | cadute corrette nel tennis con la sessione a stati [F] | motivi delle cadute | `controller-session.js` (10 s, pausa, ripresa stabile, azione interrotta al gioco); chiave di ripresa; stanza conservata alla ricarica | A, N |
| T16 | Sviluppo senza HTTPS sul telefono (i sensori lo esigono) | A | M | regola del browser [U] | il telefono non riceve `devicemotion` in sviluppo | certificato locale o tunnel HTTPS temporaneo (MS-W-01); anteprime online | Orch |
| T17 | Tocchi del palmo sullo schermo con le prese «a paddle» | A | A (TT, PB) | nel tennis i tocchi causavano buchi da ~200 ms [M] | buchi per minuto per gioco e per presa | prova di 10 minuti sul telefono dell'utente prima di foto e animazioni; in alternativa dorso = faccia del dritto | B, C |
| T18 | Lato del colpo non leggibile dal verso del gesto con il telefono dritto nel pugno | A | A (TT, PB) | lato dal gesto giusto nell'83% con assi corretti [M] | replay etichettato per lato | due indizi a voto (TT), lato dalla palla (PB); decisione con i dati di M3 | B, C |
| T19 | Simulatori con assunzioni sbagliate (telefono finto) | M | A | nel tennis il telefono finto aveva gli assi sbagliati [M] | prove di contratto sui dati veri | ogni simulatore è provato contro registrazioni vere (MS-T-03) | A |

## 2. Prodotto, sicurezza ed esperienza

| # | Rischio | P | I | Rilevamento | Mitigazione | Resp. |
|---|---|---|---|---|---|---|
| P1 | **Telefono che sfugge in casa** (TV, vetri, persone, animali vicini) | M | A | segnalazioni, domande nelle prove | avviso chiaro del laccio e dello spazio a ogni sessione (non bloccante, decisione D3); modalità compatta di base del golf; nessun gesto chiede di lanciare; parole che non invitano a lanciare | D, E, Orch |
| P2 | Responsabilità per danni in casa | B | A | — | avvisi documentati; condizioni d'uso del sito con la raccomandazione del laccio (testo da rivedere con un consulente, MS-S-01) | U |
| P3 | Impugnatura scomoda o insicura | M | A | osservazione nelle prove, domande | una sola presa insegnata per gioco con foto e animazione verificata; alternative | B–E |
| P4 | Tutorial insufficiente senza nessuno che spieghi (a casa non c'è personale) | A | A | abbandoni, tempo al primo tiro, «capisce quando il sistema è pronto?» | tutorial ≤ 60 s dimostrativo; prova senza punteggio; feedback sul perché; pagina «Come funziona» | B–E, Orch |
| P5 | Primo accesso troppo complicato (QR, permessi, rete) | A | A | tempo dal sito al «Pronto»; abbandoni per passo | QR + codice breve; un solo pulsante per i sensori; messaggi d'errore con la soluzione; diagnosi del percorso | A, N |
| P6 | Dipendenza da un solo modello di telefono | A | A | classi di dispositivo nella telemetria tecnica | matrice dei dispositivi; L3 prima dell'apertura | A |
| P7 | Gioco «clone» di un altro (stessa gesture, cambio di grafica) | M | A | revisione dei GDD contro la matrice del movimento | identità e primitive diverse per gioco (`SPORTS_COMPARISON.md`) | Orch |
| P8 | Regole confuse (mescolare federazioni o versioni) | B | M | revisione | modalità dichiarate, fonte ed edizione nei GDD | B–E |
| P9 | Privacy: dati raccolti senza base giuridica, minori | M | A | revisione dei flussi | nessun dato personale per giocare; consenso per telemetria e registrazioni; regola per i minori; consulente (MS-S-01) | Orch, U |
| P10 | Costi dell'infrastruttura online imprevisti (TURN, segnalazione) con traffico pubblico | M | M | contatori anonimi di stanze e traffico TURN | percorso diretto preferito; TURN solo se serve; limiti di frequenza; scelta del fornitore con l'utente (MS-D-01) | N, U |
| P11 | Abuso del servizio di segnalazione (stanze automatiche, tentativi sui codici) | M | M | contatori di tentativi e di stanze | id casuali a 128 bit, codici monouso a tempo, limiti per indirizzo | N |

## 3. Esecuzione

| # | Rischio | P | I | Rilevamento | Mitigazione | Resp. |
|---|---|---|---|---|---|---|
| E1 | Conflitti tra agenti (stessi file, interfacce divergenti) | M | A | conflitti di unione, prove di contratto rosse | aree di scrittura esclusive (`MULTISPORT_ARCHITECTURE.md` §12.1); contratti cambiati solo dall'orchestratore; worktree per agente | Orch |
| E2 | Contaminazione con il progetto del tennis (codice copiato senza prove, riferimenti incrociati) | M | A | ricerca di import o percorsi del tennis nel repository | decisione D1: solo idee e dati riscritti con provenienza e prove; nessun import | Orch |
| E3 | Duplicazione di logica tra i giochi | M | M | revisione | primitive e nucleo condivisi; una sola sorgente per modulo | Orch |
| E4 | **Validazione dichiarata senza prova vera** | A | A | voci di `docs/VALIDAZIONE.md` senza esito registrato | livelli L0–L5 obbligatori nei task; milestone chiuse solo al livello richiesto | Orch |
| E5 | Lavoro perso (branch o dati solo in locale) | M | A | lavoro perso nel tennis [M] | push dopo ogni passo verificato; registrazioni in spazio durevole scelto dall'utente | tutti |
| E6 | Limiti d'uso e interruzioni | A | M | interruzioni | file di ripresa (`AGENT_HANDOFF.md`); al più due agenti insieme | Orch |
| E7 | Effetti non attribuibili nelle prove (più cambi insieme) | A | M | due cambi nella stessa giornata nel tennis [M] | una variabile per sessione; confronto con controllo | Orch |
| E8 | Diritti e marchi (nomi di giochi commerciali, loghi) | B | A | revisione dei testi | nessun nome di gioco commerciale nei file; audio e immagini originali o con licenza verificata | U |
