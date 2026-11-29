# packages/platform · base comune del motion controller

Moduli **puri** usati sia dalla pagina del controller (telefono) sia dallo schermo: niente DOM, niente orologio di
sistema (il tempo arriva dai campioni o da chi chiama), niente stato globale. Stato: scritti e provati, livello **L0**
(`docs/VALIDAZIONE.md`); non ancora usati da una pagina.

| Modulo (`src/`) | Responsabilità | Prove (`test/platform/`) |
|---|---|---|
| `motion-frames.js` | riferimenti (dispositivo, giocatore), ordine degli assi del giroscopio, segno dell'accelerazione, mano (riflessione esplicita), quaternioni, filtro d'orientamento, verifica dell'ordine degli assi sui dati (`scoreGyroOrder`) | `frames.test.mjs` |
| `motion-contracts.js` | contratti versionati: `SensorFrame`, `GestureCandidate`, `SportAction`, `ControllerFeedback`, `CalibrationProfile` (estensioni per gioco isolate), telemetria senza dati personali; `frameFromRawMotion` per i campioni di `devicemotion` | `contracts.test.mjs` |
| `motion-primitives.js` | primitive di movimento: picco della velocità angolare, pausa/posa neutra, inversione del verso | `primitives.test.mjs` |
| `controller-session.js` | macchina a stati della sessione del controller (abbinato, calibrazione, pronto, in gioco, pausa, ripresa, perso) | `session.test.mjs` |
| `tuning.js` | parametri a strati con precedenza fissa e schema (limiti, unità), confronto tra configurazioni | `tuning.test.mjs` |
| `replay.js` | campioni registrati → `SensorFrame`, abbinamento con etichette (veri/falsi positivi), confronto di due configurazioni | `replay.test.mjs` |

Regole:
- unità sempre nel nome o nel contratto: ms, °/s, m/s², gradi; riferimento del dispositivo come W3C/Android (x destra,
  y alto, z fuori dallo schermo; a riposo `accelG` punta in alto);
- valori di base presi dal simulatore di tennis **solo come punto di partenza**: ogni gioco li ritara con misure;
- ogni cambiamento a un contratto alza `MOTION_CONTRACT_VERSION` e aggiunge una prova di compatibilità; i contratti li
  cambia l'orchestratore (`docs/AGENT_HANDOFF.md` §9).

Provenienza: i moduli sono stati scritti il 29/11/2026 durante lo studio multisport nel repository del simulatore di
tennis (dove non erano collegati al gioco), poi ricopiati qui e resi indipendenti: nessun import da quel progetto. Due
revisioni indipendenti (15 rilievi sul codice, tutti corretti con una prova ciascuno). Caratterizzazione sui dati veri
(`test/fixtures/campioni-reali-2026-10-28.mjs`, Android con Chrome): il picco generico ritrova i 6 colpi del riferimento
congelato del rilevatore del tennis con lo stesso istante e lo stesso picco (scarto < 1%) e nessun picco in più; la
verifica dell'ordine degli assi conferma su tutte e 5 le finestre l'ordine x,y,z di Chrome.
