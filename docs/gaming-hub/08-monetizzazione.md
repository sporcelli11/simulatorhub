# 08 · Monetizzazione, gamification e sostenibilità

Scritto il 10/12/2026 dopo la direttiva dell'utente (`docs/DECISIONI.md`, G19). Vale per ogni agente.

**Principio.** Desco è un prodotto di gioco con un potenziale commerciale. Oggi è gratuito perché è la strategia di
lancio, non perché è una promessa. Nessun agente introduce divieti che escludono la monetizzazione. Che cosa si accende
e quando lo decide l'utente. La priorità di oggi resta il gioco, e chi non spende deve poter giocare bene.

## 1. Che cosa è stato rivisto (10/12/2026)

| Dove | Com'era | Com'è |
|---|---|---|
| `CLAUDE.md`, regole di prodotto | Descoin «non si comprano», in vendita «solo cose da guardare», «mai premi a sorte, mai vantaggi in partita» | Resta solo il limite di legge (nessuna posta in denaro). Regola nuova: la monetizzazione fa parte della visione |
| `docs/DECISIONI.md` G14 «Guadagnare» e «Fisse» | Solo cosmetici, niente seconda moneta, niente premio per chi torna, niente conti alla rovescia | Superate da G19: scelte aperte dell'utente |
| `03-strategia.md` §7 | «Niente pubblicità durante le partite, niente acquisto di gettoni» | Entrate previste, da accendere per gradi |
| Informativa (`apps/hub/src/conto.js`) | «Niente pubblicità e niente vendita dei dati» | «Non li vendiamo» (la promessa sulla pubblicità è tolta) |
| Termini (`conto.js`) | I Descoin «non si comprano, non si regalano, non si cambiano in niente» | «Si ricevono giocando e non si cambiano in denaro» |
| `test/hub/muri.test.mjs` | Presentata come principio «niente muri» | Dichiarata per quello che è: un controllo che oggi non compaiano parole di cose che non esistono. Si aggiorna quando si vende |
| Commenti in `progressi.js` e nella migrazione 0003 | «Nessuna tabella di acquisti» come regola | «Arriveranno con migrazioni nuove» |

La frase «Gratis, senza pubblicità, senza account» sotto il marchio era già stata tolta il 06/12 (non era una
decisione dell'utente).

Non toccato, da decidere con l'utente: la FAQ «Si gioca con il denaro? No…» (è vera e resta vera); i documenti di
ricerca sui concorrenti (sono citazioni di recensioni, non regole).

## 2. L'unico limite che resta, e perché

**Nessuna posta in denaro sulle partite e nessuna valuta che si cambia in denaro o in premi veri.** Giochi di carte con
una posta e un premio che vale denaro sono gioco con vincita in denaro: in Italia è riservato ai concessionari
dell'Agenzia delle dogane e dei monopoli. Non è una scelta di stile. Comprare valuta virtuale e spenderla in cose
digitali è un'altra cosa ed è permesso; il punto delicato è l'uscita (cambiare la valuta in denaro, premi veri,
cessione tra utenti).

Avvisi, non divieti (li scioglie un legale prima di vendere; l'agente non è un legale):
- **Minori**: l'account è dai 14 anni. Acquisti di un minore, pubblicità profilata ai minori e meccaniche di pressione
  (serie di giorni, conti alla rovescia) sono i punti che le autorità guardano di più.
- **Premi a sorte a pagamento** (pacchetti a sorpresa): rischio legale e di negozio delle app più alto di ogni altra voce.
- **Consumatori**: prezzi in euro accanto alla valuta, recesso, rinnovo degli abbonamenti, rimborsi.
- **Negozi delle app**: nell'app Android e, domani, iOS i contenuti digitali passano dalla fatturazione del negozio
  (commissione). Sul web si può usare un fornitore di pagamenti diretto.
- **Pubblicità**: serve il consenso (banner), una base giuridica per i dati, e una regola per i giochi di carte perché le
  reti pubblicitarie li classificano spesso come «casinò simulato».
- **Vantaggi a pagamento nelle partite classificate**: è permesso; il rischio è di prodotto (fiducia nelle classifiche),
  non di legge. Si decide caso per caso.

## 3. L'architettura di oggi regge?

Sì: non c'è niente da disfare. Quello che esiste è la base giusta, quello che manca si aggiunge.

| Sistema chiesto | Oggi | Che cosa manca |
|---|---|---|
| Account e profilo con progressione | Fatto, spento (`services/api`, tabelle `users`, `user_progress`) | Accenderlo (decisione dell'utente, serve il database) |
| XP, livelli, traguardi, ricompense | Fatto in un punto solo (`packages/giocatore/src/progressi.js`), scritto dal server nella transazione della partita | Missioni, serie di giorni, stagioni: tabelle e regole nuove nello stesso pacchetto |
| Portafoglio e valuta | `descoin_ledger`: registro con una riga per movimento. Dalla migrazione 0005 accetta entrate e uscite, motivi nuovi, una colonna per la valuta e una chiave contro i doppi; `muoviDescoin` (`services/api/src/progressi.js`) non fa scendere il saldo sotto zero. Nessuna rotta lo chiama | Decidere che cosa si spende e che cosa si riceve; le rotte |
| Catalogo dei prodotti e negozio | Ogni gioco, mazzo, tovaglia, animale e colore ha un id stabile (`packages/giocatore/src/prodotti.js`), copiato nella tabella `products` (0005). Tutti liberi | Prezzi e disponibilità (decisione dell'utente); pagina del negozio |
| Diritti (chi possiede che cosa) | Tabella `entitlements` (0005) e una sola funzione, `puoUsare()` in `prodotti.js`. Oggi risponde sempre sì: tutto è libero | Chiederla da telefono, TV e server quando nasce il primo prodotto riservato; salvare la scelta del mazzo anche sull'account |
| Gratis, premium, acquistabile | Campo `accesso` sul prodotto: `libero` o `riservato`. Una prova tiene tutto libero finché l'utente non decide | La decisione dell'utente su che cosa riservare |
| Abbonamenti e pagamenti | Non c'è | Fornitore di pagamenti, ricezione delle conferme firmate dal fornitore, tabella degli ordini; nell'app la fatturazione del negozio |
| Pubblicità | Nessuno script di terzi, nessun banner del consenso | Punti della pagina dove può stare (fuori dalla partita, tra una partita e l'altra), consenso, conferma lato server per le ricompense |
| Storico delle transazioni | Il registro dei Descoin c'è | Storico degli ordini in denaro, separato dal registro della valuta |
| Risultati sicuri | Fatto: li scrive solo il tavolo, mai il client | Niente: è la condizione perché premi e classifiche valgano qualcosa |

Punti di attenzione veri:
1. **L'ospite senza account non ha un portafoglio.** Oggi si gioca senza account e il cammino dell'ospite sta sul
   telefono. Tutto ciò che vale denaro deve stare sull'account: va bene così, ma il passaggio «da ospite ad account»
   diventa il momento chiave e va disegnato bene (l'unione del codice ospite esiste già, migrazione 0004).
2. **Le personalizzazioni sono incluse nel pacchetto del sito.** I mazzi sono disegnati nel codice che tutti scaricano:
   chi non ha comprato un mazzo ha comunque i suoi file. Per i cosmetici basta che il server decida che cosa si vede
   al tavolo; per contenuti premium veri (giochi, tornei) il controllo deve stare sul server, che già tiene le partite.
3. **Il tavolo gira su Cloudflare, l'account su un servizio a parte** (`services/api`). I diritti vanno letti dal tavolo
   quando ci si siede: il canale firmato tavolo → api esiste già per i risultati (`partite-tavolo.js`).
4. **Pubblicità sulla TV.** Il tavolo sulla TV è una pagina trasmessa: uno spazio pubblicitario lì è possibile ma le
   reti lo pagano poco e Cast ha le sue regole. Da valutare a parte.

## 4. Che cosa conviene anticipare, che cosa no

**Conviene farlo adesso (costa poco oggi, costa molto dopo). Gli account sono spenti e il database è vuoto: cambiare lo
schema ora è gratis.**
1. **Fatto il 10/12 (migrazione 0005, provata su Postgres locale).** Registro della valuta con entrate e uscite,
   motivi aperti e una chiave contro i doppi per ogni movimento; colonna della valuta, così una seconda moneta non
   chiede una tabella nuova.
2. **Fatto il 10/12.** Tabelle `products` e `entitlements` e la funzione unica `puoUsare()`, con tutto ciò che esiste
   oggi segnato come libero.
   Nessuna pagina del negozio: solo il punto di controllo, così ogni cosa nuova nasce già con il suo diritto.
3. **Fatto per metà il 10/12:** un id stabile per ogni gioco, mazzo, tovaglia, animale e colore. Manca: la scelta
   salvata anche sull'account, non solo sul telefono (si fa quando si accendono gli account).
4. Un registro degli eventi di prodotto (partita iniziata, finita, ritorno, invito accettato), anonimo e nostro: senza
   numeri non si decide che cosa vendere né a chi.
5. Nei testi legali niente promesse nuove su prezzo e pubblicità (fatto oggi).
6. Nelle schermate, lasciare un posto dove un negozio e un'offerta possono stare senza rifare la navigazione
   (profilo, fine partita, scelta del mazzo).

**Prematuro (aspetta una decisione dell'utente e il legale).**
- Scegliere e collegare il fornitore dei pagamenti; fatturazione dei negozi delle app.
- La pagina del negozio, i prezzi, l'abbonamento, la valuta in vendita.
- Script pubblicitari e banner del consenso.
- Missioni, serie di giorni e stagioni: si possono costruire spente come G14, ma i numeri (quanto si riceve, quanto
  costa) dipendono dall'economia che l'utente sceglie.
- Vantaggi a pagamento in partita.

## 5. Decisioni che spettano all'utente

1. Accendere gli account (è la porta di tutto il resto).
2. Una valuta sola (Descoin, che si riceve e si compra) o due (una che si riceve, una che si compra).
3. Che cosa si vende per primo: personalizzazioni, abbonamento, o tutti e due.
4. Pubblicità: dove (mai durante una mano? tra le partite? solo con ricompensa?) e da quando.
5. Se far partire subito i punti 1-4 della sezione 4 (proposta: sì, spenti).
