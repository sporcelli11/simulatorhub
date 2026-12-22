# Desco · roadmap

Ogni fase si chiude solo con i suoi criteri di accettazione. Livelli di prova come in `docs/VALIDAZIONE.md`:
L0 automatiche · L1 browser in sviluppo · L2 telefoni e TV dell'utente · L5 altre persone.

| Fase | Contenuto | Criteri di accettazione | Stato al 03/12/2026 |
|---|---|---|---|
| 0 Fondamenta | motore, tavolo autorevole, viste private, server | prove L0 verdi; una vista non contiene mai carte altrui | **fatto** (L0) |
| 1 Hub e catalogo | pagina principale, scaffali, scheda del gioco, stagione delle feste | dal sito a una partita in meno di un minuto | **fatto** (L1); schede complete delle regole da fare |
| 2 Primo nucleo | Briscola, Tombola | partite complete TV + telefoni, rivincita, cambio gioco, rientro | **fatto** (L1); **L2 da fare** |
| 3 Pacchetto delle feste | Sette e mezzo, Scopa, Cucù, Mercante in fiera; gettoni di gioco; voce dei numeri della tombola | ogni gioco con prove di regole e partita nel browser; tavolata da 10 persone provata davvero | da fare |
| 4 Party curato | condivisione del link, turno segnalato con vibrazione, computer al posto di chi si alza, conto della serata, regole in un minuto | una serata vera senza aiuto esterno (L5) | da fare |
| 5 TV | indirizzo breve, prova su TV Samsung/LG e Fire TV, guida; valutazione Cast | tavolo leggibile a 3 metri su tre TV diverse | da fare |
| 6 Da soli | motore nel browser senza rete, app installabile, solitario | partita senza rete dopo la prima visita | **fatto in sviluppo l'11/12/2026** (passi 69 e 70 di `docs/AGENT_HANDOFF.md`: service worker, tavolo di casa, Solitario); da verificare su telefoni veri e su iPhone |
| 7 Carte di coppia | Scopone, Tressette con dichiarazioni, Briscola chiamata | regole verificate sulle fonti federali | **fatto in sviluppo l'11/12/2026** (Scopone e Tressette con le accuse c'erano già; Briscola chiamata al passo 71 di `docs/AGENT_HANDOFF.md`, regole rilette su pagat, le scelte del motore scritte in `games/briscola-chiamata/rules.js`); da provare in cinque persone vere |
| 8 Famiglia del ramino | Scala 40, Burraco, Ramino (mano lunga sul telefono) | prova d'uso della mano da 13 carte su telefoni veri prima di scrivere le regole | **in sviluppo (L0-L1)**: Scala 40 sul regolamento FISCA e Burraco ci sono dal 05/12/2026; **Ramino dal 14/12/2026** (passo 87 di `docs/AGENT_HANDOFF.md`: base delle fonti italiane, 10 carte e apertura libera, varianti nelle `options`, fonti in `ricerca/regole-da-fonti-accertate.md` §1). Da provare su telefoni veri |
| 9 Account e profili | ospite → account, statistiche, storico | parere su dati personali e minorenni; accesso senza password | da fare |
| 10 Online | stanze con tempo di mossa, abbinamento, abbandoni, segnalazioni | 100 partite simulate senza stati incoerenti; rientro dopo caduta | **in parte, in sviluppo (11/12/2026, passo 72)**: tempo per mossa facoltativo, computer al posto di chi manca, rientro dopo una caduta, cento partite simulate sul tavolo. **Da decidere con l'utente**: abbinamento fra sconosciuti e segnalazioni (minori, moderazione) |
| 11 Classifiche e traguardi | classificate, per gioco e tra amici, traguardi sobri | risultati ricontrollabili dal registro | da fare |
| 12 Tavolo | Dama, Scacchi, Backgammon, Domino, giochi di dadi | anche su un solo schermo | **in sviluppo (11/12/2026, L0-L1)**: Dama italiana, Scacchi, Backgammon, Domino (con la pesca e a blocco), Diecimila. Regole di Dama (FID 2025), Backgammon (dado del raddoppio, Crawford: WBGF), Diecimila e Tressette rilette sulle fonti il 14/12/2026 (`ricerca/regole-da-fonti-accertate.md`); non provati su telefoni e TV veri |
| 13 Senza Internet in casa | programma di casa che fa da tavolo | **DECISIONE** dell'utente | da decidere |

Fuori dalle fasi, dalla fascia 2 del catalogo (`02-catalogo.md` §4.2) si giocano in sviluppo (L0-L1) dal 14/12/2026
**Scopa a 15, Cirulla e Traversone** (passo 88 di `docs/AGENT_HANDOFF.md`; regole e varianti con le fonti in
`ricerca/regole-da-fonti-accertate.md` §6-§8). Da provare su telefoni veri e su iPhone, come gli altri.

Il **22/12/2026** gli 11 giochi di Natale sono stati rinnovati (Cucù rotondo con il Morto, tempi tenuti dal tavolo,
regolamenti con un nome, scene nuove sulla TV): `rinnovo/rapporto.md`. L0-L1; aspetta il sì di Sergio per la pubblicazione e
poi la prova con telefoni e TV veri (PRD-25, PRD-26). Lo stesso giorno il sito li ha messi in prima pagina, con un
indirizzo per ogni gioco: `sito-natale.md`; il prossimo guadagno è dividere il codice dei giochi (§H).

Il più piccolo insieme che dimostra il valore è la somma delle fasi 0-2: **c'è già**, manca la prova con telefoni e
TV veri. Prossimo passo consigliato: provarlo in casa (fase 2, L2) e intanto costruire il pacchetto delle feste.

## Come si prova adesso

Sul sito pubblicato: aprire la pagina principale su TV, computer o tablet → «Usa come tavolo» (in fondo, sotto i tre
modi e il codice; c'è solo sugli schermi larghi almeno 600 px, non sul telefono) → la pagina mostra subito codice e QR →
con due telefoni inquadrare il QR e scrivere il nome: il primo che entra è il capotavola, sceglie il gioco e tocca
«Via!». Dal telefono: «Con la TV» → il gioco → «Collega la TV» (Chromecast, oppure lo schermo duplicato).
In sviluppo: `npm test` (prove), `npm run e2e:hub` (TV e telefoni simulati, screenshot in `tools/e2e/out/`),
`npm run dev` (sito in locale su `http://127.0.0.1:8787`).
