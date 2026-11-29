# docs · indice

Per riprendere il lavoro: `AGENT_HANDOFF.md` (stato e prossimo passo), poi `DECISIONI.md` e `VALIDAZIONE.md`.

| Documento | Contenuto |
|---|---|
| `AGENT_HANDOFF.md` | stato, file, prove, decisioni, domande aperte, prossimo passo, richieste di contratto, diario |
| `DECISIONI.md` | decisioni dell'utente (D1–D9) e tecniche ereditate (E1–E6); porta di decisione per un'app nativa |
| `VALIDAZIONE.md` | livelli L0–L5, stato di ogni funzione, punti iOS da verificare (I1–I9), diario delle prove |
| `DESIGN.md` | sistema visivo «il pavimento del palazzetto»: colori, caratteri, regole; link alle tavole del concept |
| `PUBBLICAZIONE.md` | come collegare Cloudflare al repository e scaletta della prima prova a casa (MS-V-01) |
| `MULTISPORT_ARCHITECTURE.md` | piattaforma web: schermo e controller nel browser, segnalazione, WebRTC, protocollo, registro dei giochi, contratti, parametri, sicurezza d'uso e privacy, compatibilità, aree degli agenti |
| `MOTION_CONTROLLER_SPEC.md` | sensori del browser, iPhone, coordinate, calibrazione, filtri, primitive, latenza, robustezza, strumenti, matrice dei dispositivi |
| `SPORTS_COMPARISON.md` | matrice del movimento, primitive per gioco, matrice di priorità per l'uso domestico, ordine proposto |
| `TABLE_TENNIS_GAME_DESIGN.md` | tennis tavolo |
| `PICKLEBALL_GAME_DESIGN.md` | pickleball |
| `GOLF_GAME_DESIGN.md` | golf |
| `BOWLING_GAME_DESIGN.md` | bowling |
| `MULTISPORT_ROADMAP.md` | milestone M0–M7 con livello di validazione, dipendenze, prove insieme all'utente, criteri di accettazione dei giochi |
| `MULTISPORT_BACKLOG.md` | task atomici per milestone con priorità, taglia, dipendenze, accettazione, prove, livello, assegnatario |
| `MULTISPORT_RISK_REGISTER.md` | rischi tecnici, di prodotto e sicurezza, di esecuzione |
| `PLAYTEST_PROTOCOL.md` | prove a casa e a distanza, metriche comuni e per gioco, privacy |
| `MULTISPORT_AUDIT.md` | audit del simulatore di tennis (progetto separato) e che cosa ne entra in SimulatorHub (§8) |
| `riferimenti/audit-simulatore-tennis/` | i sei rapporti dell'audit, con citazioni `file:riga` del repository del tennis |

Etichette usate: **FATTO** (nel repository, provato), **PROPOSTA** (da realizzare), **DECISIONE APERTA**; fonti [F]
codice, [M] misura (nel tennis, salvo dove detto), [D] dichiarato, [U]/[S] fonte esterna, [P] pubblicazione, [I]
ipotesi, [DA MISURARE]; livelli di validazione L0–L5.

```mermaid
flowchart LR
  DEC[DECISIONI] --> ARC[ARCHITECTURE]
  AUD[AUDIT del tennis<br/>riferimento] --> ARC
  AUD --> SPEC[MOTION_CONTROLLER_SPEC]
  DEC --> SPEC
  ARC --> CMP[SPORTS_COMPARISON]
  SPEC --> CMP
  CMP --> G1[TABLE_TENNIS] & G2[PICKLEBALL] & G3[GOLF] & G4[BOWLING]
  G1 & G2 & G3 & G4 --> RM[ROADMAP]
  RM --> BL[BACKLOG]
  RM --> RK[RISK_REGISTER]
  RM --> PT[PLAYTEST_PROTOCOL]
  PT --> VAL[VALIDAZIONE]
  BL --> HO[AGENT_HANDOFF]
  VAL --> HO
```
