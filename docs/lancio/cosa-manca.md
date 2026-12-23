# Che cosa manca per andare online (aggiornato il 19/12/2026 sera, account accesi)

Un elenco solo, da tenere aggiornato a ogni passo. Punto di ripartenza del 19/12 sera: `docs/lancio/ripartenza-19-12.md`. I dettagli dei passi stanno in `docs/lancio/piano-di-lancio.md` §3
e in `docs/piattaforma/09-passi-dell-utente.md`. «Sergio» vuol dire che serve il suo account o una sua decisione;
«agente» che lo fa un agente.

Si va online in due tempi:

1. **Lancio del sito con gli account spenti**, come è oggi desco.games: si gioca da ospite, il tavolo si apre dalla
   TV o dal computer e i telefoni entrano con il codice o il QR.
2. **Account accesi in produzione** (G26, G27): «Accedi», «Registrati», il tavolo con gli amici aperto da chi ha un
   account. Accesi su desco.games dal 19/12/2026: i due tempi sono diventati uno.

## Già fatto

| Che cosa | Quando |
|---|---|
| Dominio desco.games collegato al sito; www e il vecchio indirizzo rimandano a desco.games | 18/12 |
| Piano Workers Paid di Cloudflare | 18/12 |
| privacy@desco.games attivo; informativa completa e cookie di Iubenda collegate nel sito | 18/12 |
| Ricerca del marchio «Desco» su TMview (nessun marchio vivo in Italia e UE nelle classi dei giochi) | 17/12 |
| Pagine vecchie `/screen/` e `/controller/` tolte (rispondono 404, controllato il 19/12) | 18/12 |
| QR e scritte della TV che portano a desco.games; «Schermo intero» su telefoni e tablet | 18/12 |
| Profili Instagram e TikTok @desco.games aperti | 18/12 |
| Staging con gli account accesi: Neon (Francoforte), Hyperdrive, Turnstile, email di desco.games | 18/12 |
| Account come in ogni piattaforma (G27) nel codice, spento in produzione | 19/12 |
| Audit di tutti i giochi con giocatori esperti; Burraco corretto e con «mazzo» | 19/12 |
| Film 1 approvato; film 3 montato con le voci (aspetta il giudizio di Sergio) | 18-19/12 |

## 1. Lancio del sito (account spenti)

Nel codice non manca niente di bloccante. Mancano questi passi:

| # | Chi | Che cosa | Tempo | Blocca il primo post? |
|---|---|---|---|---|
| 1.1 | Sergio | Prove sui dispositivi veri (piano §3 C): TV con il browser e QR, due telefoni, un iPhone, un invito da un'altra rete | 30 min | Sì |
| 1.2 | Sergio | Ricevitore Cast: indirizzo `https://desco.games/?ricevitore=cast` e «Publish» nella console di Google Cast (piano §3 A3) | 15 min più l'attesa di Google | No: senza, i video mostrano la TV con il browser |
| 1.3 | Agente | Fatto il 19/12 sera (`45e90bb`), resta Iubenda. Riattivare Web Analytics (Sergio ha cambiato idea il 19/12 alle 21:47): solo dopo «Accetta» nel banner, CSP, Iubenda, registro dei fornitori, nota in G28. Dettagli in `docs/lancio/ripartenza-19-12.md` §3. Non va spento nel pannello | | No |
| 1.4 | Sergio | Giorno del primo post e via alla campagna | una scelta | Sì |
| 1.5 | Agente | Fatto il 22/12: dieci Reel, tre caroselli e dieci storie dal gioco vero, senza Higgsfield. Resta il video «Si comincia così», che aspetta la prova di Chromecast (1.2) | Fatto, tranne il video | No |
| 1.6 | Sergio | Sentire un legale sulle persone generate con l'AI nei film (G25). Minori: deciso il 19/12, giocano tutti, per registrarsi 14 anni | | Consigliato prima dei film con persone generate |
| 1.7 | Agente | Statistiche senza dati personali (`docs/piattaforma/11-statistiche.md`, `npm run statistiche`), link brevi `desco.games/ig`, `/tt`, `/fb`, `/yt`, `/wa`, anteprima dei link (`anteprima.jpg`), elenco unico per il legale (`docs/legale/punti-per-il-legale.md`) | Fatto il 19/12 | No |
| 1.8 | Sergio | Guardare i pezzi del piano dal 23/12 al 6/1 (`docs/campagna/piano-editoriale-22-12.md`) e pubblicarli o programmarli. Prende il posto del pacchetto `social/lancio-20-12.md`. Prima del 29/12: una partita di lega vera con il suo account | | Sì |
| 1.9 | Sergio | Fatto il 23/12, approvati tutti. Era: guardare i 3 Reel con gli animali, il carosello e le 5 sequenze di storie nati dallo studio di PartyDuels (piano §11). Il primo esce il 27/12 | 5 min | No |
| 1.10 | Agente | Voci narranti di N1, N2 e N3: fatte il 22/12 con ElevenLabs dentro Higgsfield (voce «Leo»), su indicazione di Sergio | Fatto, approvate da Sergio il 22/12 | No |
| 1.11 | Agente | N4-N8, C5 e C6 | Fatto il 22/12, approvati da Sergio il 23/12 (`docs/campagna/partyduels/LEGGIMI.md`) | No |
| 1.12 | Sergio | Girare «Serata vera» (N9): tre o quattro adulti, una Scopa intera, 10-15 minuti di ripresa. È il format che nei confronti va meglio | una sera | No |
| 1.12b | Sergio | Filmare sei gesti a casa per la versione dal vivo di V1: TV sopra, telefono in mano sotto, solo le mani (`docs/campagna/partyduels/07-dal-vivo.md`). Vale anche come prima prova su una TV vera | 15 min, quando vuole (V1 disegnato esce comunque il 2/1) | No |
| 1.13 | Agente | Leggere i numeri il 28/12, l'8/1 e il 18/1 e scegliere il format di febbraio (`docs/campagna/partyduels/06-misure.md`) | Aperto | No |

## 2. Account accesi in produzione (accesi il 19/12/2026)

Sergio ha dato il via il 19/12/2026 («Il lancio del sito oggi deve avere gli account in produzione»), prima delle prove
B11 sullo staging e prima della rilettura di un legale: i due rischi restano aperti e sono qui sotto.

| # | Chi | Che cosa | Stato |
|---|---|---|---|
| 2.1 | Sergio | Prova con un telefono vero, **ora su desco.games**: registrazione, conferma dell'email, accesso, «Password dimenticata?», tavolo con gli amici, cambio dell'email, cancellazione dell'account | Da fare |
| 2.2 | Agente | Neon `production`: migrazioni 0001-0007 (la 0007 è il sesso), ruolo dell'app con la password generata nello script, 28 giochi e 65 prodotti; Hyperdrive «tavolata-produzione» senza cache | Fatto |
| 2.3 | Agente | Segreti del Worker di produzione (AUTH_SECRET, CANCELLAZIONI_CHIAVE, SFIDA_SEGRETO, TURNSTILE_SECRET_KEY), widget Turnstile «Desco», email da noreply@desco.games | Fatto |
| 2.3b | Sergio | Backup e pulizia di notte (`.github/workflows/database.yml`): su GitHub l'ambiente «produzione» con il segreto `MIGRATION_DATABASE_URL` e la variabile `PULIZIA_ATTIVA=si`. Senza, un account non confermato non si cancella dopo 7 giorni, come invece dicono informativa e termini | Fatto il 19/12: pulizia provata (run 50496860024). Backup ancora spento (`BACKUP_ATTIVO`, R2) |
| 2.4 | Agente | Iubenda: Turnstile, «Registrazione diretta» con email, password, nome, cognome, data di nascita, sesso, nazione, città, dati di utilizzo. Neon, email di Cloudflare e HIBP non si possono aggiungere con il piano di oggi (servizi personalizzati: piano superiore); sono scritti in «I tuoi dati in breve» | Fatto, con questo limite |
| 2.5 | LEG, poi un legale | Termini d'uso completi (`apps/hub/src/termini.js`, `docs/legale/termini-d-uso.md` con le fonti e i punti da far rileggere); i termini di Iubenda chiedono il piano Advanced | Testo fatto; il 19/12 un amico legale di Sergio dice che per ora va bene (a voce). Aggiunti l'indirizzo del titolare (Trani) e «giocano tutti, per registrarsi 14 anni» |
| 2.6 | Sergio | Il via | Dato il 19/12 |
| 2.7 | Agente | `ACCOUNTS=accesi` e `TAVOLI_GIURISDIZIONE=eu` in produzione, prove sul sito pubblicato (`/api/stato` dice «accesi», registrazione con il sesso, termini senza «Bozza») | Fatto (commit `6209320`) |
| 2.8 | Agente | Documenti della piattaforma che parlano ancora dei codici al posto della password (02, 04, 05, 06, 09) | Da fare |

Rischi aperti: nessuna prova con un telefono vero sul sito pubblicato; termini e informativa con un parere solo a voce;
backup del database spento; nessuno strumento per sospendere un account (oggi si farebbe a mano sul database).

## Non verificato

iPhone, Chromecast vero dopo la pubblicazione del ricevitore, TV Samsung e Chromium 94, reti diverse, che cosa
registra Workers Logs. Tutto il resto del «Non verificato» di `docs/AGENT_HANDOFF.md`.
