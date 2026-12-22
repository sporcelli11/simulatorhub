# Audit del prodotto · com'era Desco il 22/12/2026, prima del rinnovo

Ricostruito leggendo il codice e guardando partite registrate (telefoni e TV simulati), non dai nomi dei file. Il
dettaglio per gioco è in `giochi/*.md` («Com'è oggi» e «Problemi»), quello comune in `ux-ui.md`.

## 1. Come funziona

| Domanda | Risposta | Dove |
|---|---|---|
| Come parte una partita | Chi apre il tavolo sceglie il gioco e le regole nel salotto, gli altri entrano con codice o QR, il capotavola tocca «Via!». Il tavolo mescola con un numero di partenza sigillato (la sua impronta si vede prima) | `apps/hub/src/salotto.js`, `services/table/src/table.js`, `packages/engine/src/sigillo.js` |
| Chi partecipa | Persone (un gettone segreto per telefono), computer aggiunti dal capotavola, la TV come schermo senza posto | `table.js` (`members`, `seats`) |
| Chi è l'host | Il capotavola: apre, cambia regole e gioco, manda via, fa ripartire. Se se ne va passa a un altro | `table.js` |
| I turni | Il motore dice di chi è il turno e quali mosse sono valide (`status`, `legal`). Il telefono propone una mossa, il tavolo la controlla e solo allora la applica | `packages/engine/src/match.js` |
| Come si parlano i dispositivi | WebSocket verso un oggetto unico per tavolo (Durable Object). A ogni mossa ognuno riceve **la propria** vista intera; una rivista vecchia si scarta. Si rientra con lo stesso gettone e si ritrova il posto | `services/table/src/durable.js`, `apps/hub/src/rete.js` |
| Che cosa vede la TV | `rules.view(state, null)`: solo il pubblico | ogni `games/*/rules.js` |
| Che cosa resta sul telefono | `rules.view(state, posto)`: le proprie carte e le proprie mosse | come sopra |
| Che cosa si salva | Lo stato del tavolo nel Durable Object; una partita finita va nel database solo con account confermati | `services/table`, `services/api` |
| TV e QR | Pagina `#/tv` con codice e QR, oppure Chromecast («Collega la TV») | `apps/hub/src/tv.js`, `cast.js` |
| Leghe | Private e con classifica; contano solo i risultati scritti dal tavolo | `docs/gaming-hub/leghe` |

## 2. Che cosa si riusa

Motore e contratto delle regole, `momento/scena/evento`, figurine, arene (una per gioco di Natale), pedine, `conta()`,
volo delle carte (`motion.js`), coda dei fotogrammi (`coda.js`), giri di prova, foto e film (`tools/qa`, `tools/e2e`).

## 3. Problemi trovati, dal più grave

1. **Privacy, Cucù**: chi rientrava riceveva anche la carta ceduta dal vivo. Corretto, con la sua prova.
2. **Partite che si fermavano**: Quiz, Mimi, Mercante, Trentuno e Nomi cose città aspettavano il telefono di una persona
   precisa. Ora il tempo lo tiene il tavolo.
3. **Finali che non si vedevano**: nel Cavadduzzu, nel Mercante, nell'Asino e nella Tombola il foglio della fine copriva
   il momento più bello; sulla TV le ultime righe si tagliavano.
4. **Cucù**: i giocatori erano in griglia: non si capiva chi stava a destra e chi a sinistra.
5. **Il Morto**: decideva solo chi era accusato, quindi bastava negare.
6. **Regole**: Trentuno a mazzo finito, premio della riga già pronta nella Tombola, prezzo che cambiava mentre si comprava
   nel Mercante, una lettera sola valida in Nomi cose città.
7. **Nessun inizio e nessuna festa**: la partita cominciava con «Mazzo sigillato» e finiva con una tabella.
8. **Scene sopra le carte** in cinque giochi; vibrazione anche con «Silenzioso».

## 4. Limiti dell'audit

Nessun telefono, TV o iPhone vero. Da questa sessione Wikipedia e pagat non si aprono: le regole nuove si appoggiano a
testi già riletti nel progetto o restano opzioni spente con la fonte dichiarata.
