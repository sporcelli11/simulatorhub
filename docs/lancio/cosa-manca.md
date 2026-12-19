# Che cosa manca per andare online (aggiornato il 19/12/2026)

Un elenco solo, da tenere aggiornato a ogni passo. I dettagli dei passi stanno in `docs/lancio/piano-di-lancio.md` §3
e in `docs/piattaforma/09-passi-dell-utente.md`. «Sergio» vuol dire che serve il suo account o una sua decisione;
«agente» che lo fa un agente.

Si va online in due tempi:

1. **Lancio del sito con gli account spenti**, come è oggi desco.games: si gioca da ospite, il tavolo si apre dalla
   TV o dal computer e i telefoni entrano con il codice o il QR.
2. **Account accesi in produzione** (G26, G27): «Accedi», «Registrati», il tavolo con gli amici aperto da chi ha un
   account. Oggi gli account sono accesi solo sullo staging.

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
| 1.3 | Sergio | Pannello Cloudflare: Web Analytics e Zaraz spenti sul dominio; che cosa scrive Workers Logs (c'è l'IP?) | 5 min | Sì, per l'informativa |
| 1.4 | Sergio | Giorno del primo post e via alla campagna | una scelta | Sì |
| 1.5 | Agente, poi Sergio | Strategia social e carosello di lancio (in corso), stima dei crediti di Higgsfield da approvare | | Sì |
| 1.6 | Sergio | Sentire un legale sui minori che giocano da ospiti e sulle persone generate con l'AI nei film (G25) | | Consigliato prima del lancio pubblico |

## 2. Account accesi in produzione

Nessuno mette `ACCOUNTS=accesi` in produzione prima dei passi 2.1, 2.5 e 2.6.

| # | Chi | Che cosa |
|---|---|---|
| 2.1 | Sergio | Prove sullo staging con un telefono vero (B11): registrazione, conferma dell'email, accesso, «Password dimenticata?», tavolo con gli amici, cambio dell'email, cancellazione dell'account |
| 2.2 | Agente | Ramo `production` di Neon: migrazioni 0001-0006, ruolo dell'app con la password generata nello script, giochi; Hyperdrive di produzione senza cache |
| 2.3 | Agente | Segreti del Worker di produzione (AUTH_SECRET, CANCELLAZIONI_CHIAVE, SFIDA_SEGRETO, TURNSTILE_SECRET_KEY), widget Turnstile di produzione, invio delle email da noreply@desco.games, backup e pulizia di notte |
| 2.4 | Agente | Iubenda: aggiungere Neon, Turnstile, le email di Cloudflare e il controllo delle password (HIBP); rileggere «I tuoi dati in breve» |
| 2.5 | Sergio, con un legale | Termini e consensi: oggi sono una bozza («2026-12-bozza») da rivedere prima di accendere gli account (`docs/DECISIONI.md`, «Informativa e termini») |
| 2.6 | Sergio | Il via |
| 2.7 | Agente | Nello stesso rilascio: `ACCOUNTS=accesi` e `TAVOLI_GIURISDIZIONE=eu` in produzione (i tavoli nascono in UE), prove sul sito pubblicato |
| 2.8 | Agente | Documenti della piattaforma che parlano ancora dei codici al posto della password (02, 04, 05, 06, 09) |

## Non verificato

iPhone, Chromecast vero dopo la pubblicazione del ricevitore, TV Samsung e Chromium 94, reti diverse, che cosa
registra Workers Logs. Tutto il resto del «Non verificato» di `docs/AGENT_HANDOFF.md`.
