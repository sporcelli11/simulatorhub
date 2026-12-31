# Backoffice · tempo reale, analisi e tavoli fermi

Stato: **pubblicato** il 31/12/2026 alle 7:04 con il sì di Sergio (commit `8de9cca1`). Decisione G40.
Richiesta di Sergio (30/12): vedere in tempo reale chi c'è e a che cosa gioca, capire dove si abbandona e se i numeri sono
buoni; chiudere i tavoli dove nessuno gioca più.

## 1. La Sala

Un Durable Object solo per tutto Desco (`services/sala/`, binding `SALA`, migrazione v5; niente migrazioni di Postgres).

- `avviso.js`: ogni tavolo manda un riassunto di **soli numeri** quando cambia gioco, fase, persone collegate, computer, TV o
  partite. Le mosse da sole non mandano niente. Il tavolo non aspetta la risposta: se la Sala è giù si perde un conto.
- `sala.js` (logica pura): confronta il riassunto con quello di prima e tiene un conto al giorno, in ora italiana.
- `durable.js`: scrive solo ciò che cambia (di norma due righe per avviso), niente sveglie, collegamenti che dormono.
- Persone = **collegate adesso**, non posti occupati: chi se n'è andato tiene il posto e prima gonfiava i numeri.
- «Da soli» = una persona sola; «insieme» = almeno due.
- «Lasciata» = la partita si interrompe, oppure nessuno è collegato da 5 minuti (contata dal momento in cui sono usciti). Se
  qualcuno torna il conto si corregge. Una partita chiusa dalla console esce dai conti.
- **Prove a parte**: browser guidati da un programma (`navigator.webdriver`, user agent) e i dispositivi con «Non contare le
  mie partite» (`desco.prova` in localStorage, si accende in «Adesso»).

## 2. Chi guarda le pagine e le visite

`apps/hub/src/presenza.js` tiene un WebSocket `/api/presenza` quando la pagina è in vista e la persona non è a un tavolo. Solo
dopo «Accetta» sul testo che lo dice (nuova frase nel riquadro, scelta salvata con `p: 1`); chi aveva accettato prima non si
conta tra chi guarda le pagine finché non sceglie di nuovo. Mai sulla TV. La Sala conta i collegamenti e basta. Le visite
passano da `/api/stato?v=1`, come prima.

## 3. Le due pagine della console

- **Adesso** (`GET /api/admin/adesso`): è la prima pagina. Si rilegge ogni 5 secondi se è in vista; dopo 10 minuti senza un
  tocco si ferma, così la sessione può scadere. Non tocca il database.
- **Come va** (`GET /api/admin/analisi?giorni=1|7|30`): i giorni della Sala e, per quelli prima, i contatori di Analytics
  Engine (`fonte: 'contatori'`): questi dicono solo cominciate e finite, quindi le non finite sono «ignote».
- `Tavoli e partite` usa le persone collegate vere («1 su 2»).
- Sotto i 900 px le voci stanno dietro «Menu» e nessuna pagina esce dal bordo (provato a 360, 411 e 768 px).

### Gli ospiti (Sergio, 31/12/2026)

L'**ospite** è chi si siede oltre a chi ha aperto il tavolo, con o senza account. Il computer non conta.

- **Per tavolo** (Sala, solo numeri): il massimo di persone insieme meno una, così chi esce e rientra non conta due volte; se un
  ospite se ne va e ne arriva un altro al suo posto il conto è più basso del vero. `inviti` nel conto del giorno: tavoli aperti
  per giocare insieme (`x-desco-amici`, lo scrive il Worker dal modo), con almeno un ospite, chiusi senza, ospiti, con account.
- **Chi apre il link o il QR e non si siede**: la pagina apre il WebSocket con `arrivo=1` la prima volta e `arrivo=2` se si
  ricollega o si ricarica; il tavolo aumenta un numero (`nonSiSiede`, `table.js`) quando il primo collegamento si chiude senza
  un posto, e lo toglie se poi la persona si siede. Nessun codice del telefono.
- **Per partita, anche nei giorni passati** (`GET /api/admin/partite-cominciate`): dai contatori di Analytics Engine, che da sempre
  segnano le persone al «Via!» (`double2`); `double6` aggiunge gli ospiti con un account. Nessuna scrittura in più.
- **Da quando**: la media per partita e l'elenco valgono per circa tre mesi indietro (prove nostre comprese fino al 31/12); tavoli
  senza ospiti, account e link valgono da `ospitiDal`, cioè dalla pubblicazione, e la pagina lo dice.

## 4. Il giudizio (`services/sala/src/giudizio.js`)

1. Sotto 20 partite (50 visite) si scrive «È presto per dirlo».
2. Un tasso è «Va bene» o «Va male» solo se tutto il suo intervallo di Wilson al 95% sta da una parte della soglia; una
   differenza con il periodo prima si dice solo se è significativa al 95%.
3. Riferimenti: Poki, https://developers.poki.com/guide/reading-results (letto il 30/12/2026): 65% di chi apre un gioco arriva
   a giocare, 5 minuti in media. Confrontabili solo in parte, e la pagina lo dice. **Nessuna fonte seria** trovata sulle partite
   di carte online finite: la soglia della metà è nostra, e la pagina lo dice.

## 5. I tavoli che si chiudono da soli (`services/table/src/table.js`, `chiusuraDi`)

| Quando | Si chiude dopo |
|---|---|
| Nessuno è collegato | 5 minuti |
| Le pagine sono aperte ma nessuno fa niente | 10 minuti, poi avviso «C’è ancora qualcuno?» con «Continua» per 2 minuti |
| Come sopra, nei giochi che vanno avanti da soli (Tombola) | 20 minuti, poi l'avviso per 2 minuti |
| È rimasta solo la TV | 30 minuti |

Le mosse automatiche e quelle del computer non contano come gioco. Se chi ha aperto il tavolo se ne va e altri giocano, la
partita continua. Chi chiude la pagina ritrova la partita entro 5 minuti (dopo 1 minuto gioca il computer al suo posto); nel
salotto con altri, e nei giochi senza computer, il posto si libera dopo 1 minuto. Perciò i punti 10.5 e 14.2 dei termini sono
cambiati (versione 2026-12-30): chi ha un account li riaccetta.

## 6. Con gli account spenti (dal 25/1/2027)

Con `ACCOUNTS` «spenti» il Worker passa `/api/admin/*`, e solo quello, alla Sala, che esegue l'API come se gli account
fossero accesi. Provato con `wrangler dev` (workerd) e Postgres locale: attivazione con la passkey, «Adesso», analisi, tavoli.
Devono restare: segreti, Hyperdrive, Neon. **Non verificato**: quanto calcolo dà Cloudflare a un Durable Object sul piano
gratuito, quello vero. Nei contatori resta tutto; nel database non si scrive più niente.

## 7. Prove

Gli ospiti: `test/sala/ospiti.test.mjs` e tre telefoni simulati nel browser in `console-tempo-reale.mjs` (chi apre, chi arriva e ricarica, chi se ne
va). **Non provato**: la domanda SQL delle partite una per una sui contatori veri (serve il segreto del Worker).

`test/sala/*.test.mjs`, `test/table/chiusura.test.mjs`, `test/hub/ancora-qui.test.mjs`, `tools/e2e/console-tempo-reale.mjs`
(telefono 411 × 891, partita vera, avviso, chiusura, 14 pagine senza sbordare). Sul sito vero (31/12): pagine, termini, una mossa e l'accesso
negato senza passkey. Non provato: le due pagine con la passkey sul sito vero, telefoni veri.
