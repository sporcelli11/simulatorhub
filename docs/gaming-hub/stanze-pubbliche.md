# Tavoli aperti a tutti

Richiesta di Sergio del 31/12/2026: chi apre un tavolo può lasciarlo aperto, e chi è sul sito in quel momento vede da solo i
tavoli a cui può sedersi, con giochi diversi. Decisione G41 in `docs/DECISIONI.md`. **Sul ramo, non pubblicato.**

## 1. Che cosa vede la persona

- **«Con chi è su Desco»** è la terza scelta quando si tocca «Gioca» in un gioco adatto. La partita comincia subito contro il
  computer; chi arriva prende il posto del computer. Così nessuno aspetta davanti a un tavolo vuoto.
- **«Tavoli aperti adesso»** compare sull'Inizio, in «Scegli il gioco» e nella pagina del gioco, con quante persone ci sono,
  quanti posti sono liberi e «Siediti». Cambia da solo. **Se non c'è nessun tavolo non si vede niente**: niente tavoli o
  persone finte, niente «0 tavoli».
- **«Chi può entrare»**, nel tavolo con gli amici: «Solo chi inviti» (sempre la scelta di partenza) o «Tutti». Si cambia anche
  durante la partita dal menu «⋯», «Aperto a tutti». Lo fa solo il capotavola.
- Gli inviti con link, codice e QR non cambiano.

## 2. Sconosciuti allo stesso tavolo

Possono esserci anche bambini, e chi gioca senza account non dice la sua età. Quindi al tavolo aperto **non c'è niente da
scrivere e niente che dica chi è una persona**:

- ognuno si chiama come il suo animale («Volpe», «Volpe 2»); il nome scritto sul telefono non si mostra agli altri, e chi si
  siede dall'elenco non lo manda nemmeno. Se il capotavola richiude il tavolo e non è entrato nessuno tornano i nomi di prima;
  se è entrato qualcuno restano gli animali fino alla fine del tavolo;
- niente chat: solo le reazioni pronte che ci sono già;
- il capotavola può **togliere** una persona, che non rientra a quel tavolo;
- chiunque può **segnalare**: con due persone diverse chi è segnalato lascia il tavolo. Nessuno vede chi ha segnalato;
- da quando le persone sono due ogni mossa ha un minuto: se uno sparisce il tavolo va avanti;
- chi subentra a partita cominciata non prende punti né statistiche.

**Limiti.** Chi cambia telefono o cancella i dati del browser può rientrare. In un tavolo per due la seconda segnalazione non
può arrivare: chi disturba lo toglie il capotavola, e l'altro può alzarsi. Nessuno guarda i tavoli in diretta.

## 3. I giochi, e perché

| Gioco | Aperto a tutti | Perché |
|---|---|---|
| Briscola, Scopa, Rubamazzo, Dama, Scacchi, Domino | sì | si giocano a distanza, il computer tiene il posto, non si scrive niente, finiscono presto |
| Quiz delle feste | dopo | va bene tra sconosciuti, ma manca il subentro a metà |
| Burraco, Scala 40, Ramino e gli altri giochi lunghi | dopo | 45-90 minuti: tra sconosciuti è facile che uno se ne vada |
| Mimi | no | si gioca a voce, nella stessa stanza |
| Nomi cose città | no | si scrive testo libero |
| Tombola, Sette e mezzo, Mercante in fiera, Cavadduzzu, Diecimila | no | gettoni o dadi: tra sconosciuti ricordano il gioco d'azzardo (`lezione` sulle regole di TikTok e Meta) e vogliono un gruppo |
| Solitario | no | si gioca da soli |

L'elenco è `GIOCHI_APERTI` in `services/table/src/aperti.js`: **un gioco nuovo resta chiuso** finché non ci si aggiunge.

## 4. Come funziona

- Il tavolo dice alla **Sala** (`services/sala`, la stessa della console) se è aperto e quanti posti ha. La Sala manda l'elenco
  alle pagine collegate a `/api/aperti` (WebSocket, solo a pagina visibile, mai sulla TV). Non riceve niente di chi guarda.
- **Nessuna migrazione, nessun servizio nuovo, nessuna scrittura per chi guarda.** Funziona senza account, quindi anche dopo
  il 25/1/2027. Finché gli account sono accesi vale G26: per un tavolo con gli amici, anche aperto a tutti, serve l'account;
  per sedersi mai.
- I browser automatici vedono solo i tavoli di prova e i loro non si mostrano a nessuno.
- Lingue diverse allo stesso tavolo funzionano già: non si mostra la lingua perché non c'è niente da scrivere.

## 5. Capire se serve

In «Come va» della console, «I tavoli aperti a tutti»: quanti se ne aprono, quanti trovano almeno una persona, quante si
siedono, quante sono tolte e segnalate. Sotto i 20 tavoli la console dice che è presto. Se dopo un mese quasi nessun tavolo trova
qualcuno, la funzione si toglie svuotando `GIOCHI_APERTI`: i tavoli tornano tutti com'erano.

## 6. Righe per i termini (proposta, da mettere solo con il sì di Sergio)

Le righe dell'informativa in breve (`apps/hub/src/conto.js`) sono già sul ramo e non fanno riaccettare niente. I termini invece,
se cambiano, li deve riaccettare chi ha un account. Con il sì si aggiorna la versione in `apps/hub/src/termini.js`, in
`services/api/src/consensi.js`, la copia in `docs/legale/termini-d-uso.md` e l'inglese.

| Articolo | Italiano | Inglese |
|---|---|---|
| Che cosa puoi fare su Desco | Puoi anche aprire un tavolo a tutti: chi è su Desco in quel momento lo vede e può sedersi. Un tavolo è aperto a tutti solo se lo sceglie chi l'ha aperto. | You can also open a table to everyone: people on Desco at that moment can see it and take a seat. A table is open to everyone only if the person who opened it chooses so. |
| Minori e genitori | Ai tavoli aperti a tutti si può giocare con persone che non si conoscono. Non si può scrivere agli altri, e ognuno si chiama come il suo animale. | At tables open to everyone you may play with people you do not know. Nobody can write to the others, and everyone goes by the name of their animal. |
| Segnalazioni e decisioni | A un tavolo aperto a tutti puoi segnalare un giocatore dal menu del tavolo. Se lo segnalano due persone, o se lo toglie il capotavola, il giocatore lascia quel tavolo e non può rientrare. Può sedersi agli altri tavoli. | At a table open to everyone you can report a player from the table menu. If two people report a player, or the host removes them, that player leaves the table and cannot come back to it. They can still sit at other tables. |

Testo per Iubenda, da aggiungere quando si pubblica: le due righe nuove di `conto.js`. **Non è un parere legale**: la parte sui
minori resta tra i punti da far vedere a un legale (`docs/legale/punti-per-il-legale.md`).

## 7. Prove

`test/table/aperti.test.mjs`, `test/sala/aperti.test.mjs`, `test/hub/aperti.test.mjs`; nel browser `npm run e2e:aperti` (più
telefoni finti, anche in inglese e sul computer). Non provato: telefoni veri, iPhone, Cloudflare vero, tante persone insieme.
