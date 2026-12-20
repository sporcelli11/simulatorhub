# Backoffice · fase 9: valute e negozio

Sezione «Valute e negozio» della console. Solo letture di dati veri (`GET /api/admin/valute?giorni=7|30|90`,
`services/api/src/admin/valute.js`):

- **Descoin**: quanti sono in circolo negli account con l'email confermata, saldo più alto e saldo a metà classifica;
  quanti ne sono entrati nel periodo e per quale motivo (account nuovo, partite, vittorie, traguardi; quanti contro il
  computer). Le regole (500 all'inizio, tetti della settimana) vengono da `packages/giocatore/src/progressi.js`.
- **Livelli**: quanti account per livello (il livello si ricava dai punti con `livelloDi`, come nell'app).
- **Traguardi**: quanti account hanno preso ciascun traguardo.
- **Prodotti e diritti**: i prodotti del codice (`packages/giocatore/src/prodotti.js`) con accesso e stato del database
  e i diritti attivi. Oggi sono tutti liberi.
- **Spenti per ora**: negozio, acquisti, abbonamenti, pubblicità, missioni, eventi e tornei. La console lo dice e basta.

## Che cosa non fa, di proposito

- Nessun pagamento, nemmeno di prova, e nessun pulsante per comprare (richiesta di Sergio: niente pagamenti finti;
  G19: tutto ciò che muove denaro vero passa prima da un legale).
- Nessuna rotta che cambia saldi, prodotti o diritti: i Descoin li scrive solo il server a fine partita. Una prova
  controlla che fra le rotte della console non ce ne sia una che cambia valute.
- Le strutture per accendere un negozio ci sono già (tabelle `products` ed `entitlements`, `puoUsare`): quando Sergio
  decide che cosa accendere, la console aggiungerà le operazioni (regalare un diritto, ritirare un prodotto) con il
  registro e la conferma con la passkey.

## Prove

- `test/db/backoffice.db-test.mjs`, «valute: …»; `tools/e2e/admin-console.mjs` (sezione aperta, nessun pulsante per pagare).

## Non verificato

- Sul sito vero con account veri (oggi i numeri sono piccoli). Non serve «migra»: usa tabelle che ci sono già.
