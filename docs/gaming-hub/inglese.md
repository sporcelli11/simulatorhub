# Desco in inglese

Richiesta di Sergio del 29/12/2026: «Prevedi tutta la presenza del sito anche in lingua inglese». L'italiano resta la
lingua principale e non cambia. Decisione: `docs/DECISIONI.md` G38.

## 1. Come funziona per chi gioca

- L'italiano sta dove stava (`desco.games/…`), l'inglese sotto **`/en/`** (`desco.games/en/burraco`, `/en/chess`,
  `/en/guide`, `/en/tv`). Ogni pagina ha la sua gemella (`games/indirizzi.js`, `COPPIE`), dichiarata ai motori di ricerca
  (`hreflang`, sitemap, `og:locale`).
- **Nessuna pagina cambia lingua da sola**: chi ha il browser in un'altra lingua vede in alto un invito («Desco is in
  English too.»). «English» e «Italiano» stanno in fondo all'Inizio, nel menu a sinistra del computer e nel menu del
  tavolo. La scelta si ricorda sul telefono (`desco.lingua`) e da lì vale su ogni pagina (`apps/public/presto.js`).
- **I link di un tavolo o di una lega**, senza una scelta, si aprono nella lingua del telefono.

## 2. Allo stesso tavolo con lingue diverse

Ogni telefono tiene la sua lingua. La **TV parla la lingua di chi ha aperto il tavolo** (`table.lingua`, dal saluto del
capotavola; `seguiCapotavola` in `lingua.js`): è uno schermo solo, due lingue insieme raddoppierebbero le scritte. Se il
capotavola cambia lingua a partita in corso, la TV lo segue e nessuno perde il posto. Con Chromecast il telefono manda
`{ codice, lingua }` e il ricevitore carica il programma nell'altra lingua nella stessa pagina (`cast.js`): **mai provato su
un Chromecast vero**.

## 3. Come è fatto

L'inglese è una **copia scritta dalla build**, non un secondo sito da mantenere. `npm run build`:

1. costruisce il sito italiano come prima;
2. `tools/testi/inglese.mjs` copia i sorgenti in `.inglese/` (non sta nel repository) e cambia i testi:
   - `testi/inglese/*.json`: italiano → inglese. `"Passo ⟦apps/hub/src/prova.js⟧"` vale per un file solo;
   - `testi/inglese/codice.txt`: le toppe, dove non basta un altro testo (articoli, plurali, ordine delle parole, parole
     singole in minuscolo, che lo strumento non considera testi);
   - regole automatiche: ` e ` tra due pezzi → ` and `, `${n} punti` → `${n} points` (`CONTATE`);
3. costruisce la copia in `dist/en/`.

**Chi aggiunge o cambia un testo visibile scrive anche l'inglese**, altrimenti la build si ferma e dice quale testo
manca. `npm run testi:inglese` lo controlla in un secondo.

I valori delle opzioni (`'una mano sola'`) e gli altri identificatori **non si traducono**: li confronta il tavolo. Se uno
strumento li prende per testi, la riga va in `99-nomi-del-codice.json` uguale a sé stessa.

### Le parole

Inglese britannico, frasi intere, «you». I nomi dei giochi della tradizione restano italiani (Scopa, Briscola, Tombola)
con una frase che li spiega; hanno il nome inglese Chess, Italian Draughts, Dominoes, Solitaire, Backgammon, Charades,
Game of the Goose, Holiday Quiz, Names, Things, Cities, Ten Thousand. Partita *game*, smazzata *round*, mano *hand*, presa
*trick*, mazzo *deck*, tallone *stock*, pozzo *discard pile*, denari/coppe/spade/bastoni *coins/cups/swords/batons*,
fante/cavallo/re *jack/knight/king*, capotavola *host*, gettoni *chips*, briscola *trump suit*. Domande del Quiz: tradotte;
dove la risposta dipendeva dall'italiano la domanda dice «Italian…».

## 4. Le frasi che arrivano dal tavolo

Il server parla solo italiano: errori, motivi, domande del Quiz, parole dei Mimi. La pagina inglese le traduce con
l'elenco che la build le scrive (`dal-server.js`, circa 2.200 frasi; `apps/hub/src/parole-tavolo.js`). Così il tavolo non
deve sapere chi legge che cosa.

## 5. La voce

Leo parla italiano. Se il capotavola gioca in inglese la voce parte **spenta**; si può accendere («in Italian»). Una voce
inglese non è stata fatta: 420 battute, circa **62 crediti** di Higgsfield come per l'italiano (stima dal lavoro del 22/12),
da spendere solo con il sì di Sergio. Il punto d'attacco è `packages/narratore/src/impostazioni.js`.

## 6. Account, email, termini

- La pagina manda `x-lingua`: conferma dell'email e nuova password partono in inglese, con i link a `/en/`
  (`services/api/src/email.js`). Gli errori degli account si traducono nella pagina.
- Se l'accesso con Google o Microsoft non riesce, il server torna sempre a `/?accesso=errore`: `presto.js` riporta alla
  lingua da cui si è partiti (`desco.accesso-lingua`, solo in quella scheda).
- **Termini e privacy**: la versione inglese è di cortesia e lo dice in cima («the Italian text is the one that counts»).
  I termini li deve rileggere un legale.
- **Informativa e cookie** (30/12/2026): il piano Essentials di Iubenda ha una lingua sola (più lingue solo da Advanced) e le loro
  condizioni vietano di copiarne i testi. In inglese le pagine `#/testi/privacy` e `#/testi/cookie` sono scritte da noi
  (`testi/inglese/privacy.js`) con le stesse informazioni; vale quella italiana, collegata in cima. Il nome del titolare resta solo su
  Iubenda. **Chi cambia l'informativa su Iubenda** (un servizio, un dato, un tempo) aggiorna anche quel file.

## 7. Come si prova

- `test/testi/inglese.test.mjs`: niente senza inglese, pezzi `{1}` uguali, identificatori uguali, partite uguali nelle due lingue.
- `npm run e2e:inglese`: tutte le pagine, la scelta della lingua, il tavolo misto con la TV, il Chromecast con un ricevitore
  finto (parte `chromecast`; su un Chromecast vero non è stato provato). Le altre prove nel browser partono in `it-IT`.
- `LINGUA=en node tools/e2e/hub-giochi.mjs [id]` e `LINGUA=en node tools/e2e/hub-prova.mjs [id]`: partite e giri di prova.
- Tutte raccolgono ogni testo comparso, anche per un attimo, e segnalano le parole italiane (`tools/e2e/lib/caccia.mjs`).
- Immagini delle pagine: `LINGUA=en` per `foto-racconto.mjs` e `foto-sito.mjs` → `apps/public/en/`.
