# Priorità di prodotto fino al lancio e nelle due settimane dopo (PRD)

Scritto il 17/12/2026. Parte dalle richieste aperte in bacheca (`npm run agenti:leggi -- --agente desco-prodotto`,
letto oggi) e dalla roadmap (`docs/gaming-hub/07-roadmap.md`). I numeri PRD rimandano a
`docs/organizzazione/attivita/prodotto.json`; i dettagli di ogni lavoro sono in `pronti-al-lancio.md`.

## Il criterio

Fino al lancio si fa solo ciò che serve perché il sito sia vero, raggiungibile e regga. Niente giochi nuovi e niente
ritocchi d'aspetto: ogni modifica in più è un rischio sul ramo che pubblica da solo. Dopo il lancio comandano le
segnalazioni delle persone, non la roadmap.

## Richieste aperte in bacheca che toccano PRD

| Richiesta | Stato in bacheca | Che cosa ne facciamo |
|---|---|---|
| Prova sulla TV Samsung UE32J6300 e sui telefoni veri, anche iPhone (10/12, per l'utente) | da verificare | Entra nel lancio come PRD-9 e PRD-10: è la prova che manca da più tempo. |
| Piano di lancio nuovo, dominio, privacy (17/12, per l'utente) | da verificare | Le scelte di Sergio aprono PRD-1, PRD-2, PRD-3 e PRD-6. |
| La TV sul Chromecast parte, icona della TV collegata (14/12, per l'utente) | da verificare | Si chiude con la prova C1 dentro PRD-9, dopo la pubblicazione del ricevitore. |
| Appunti di Sergio dell'11/12: Cucù, Scopa, Leghe, uscita dal tavolo, traguardi | da verificare | Fatti in sviluppo; Sergio li guarda durante la prova PRD-9. Niente lavoro nuovo prima del lancio (PRD-19). |
| Prima di accendere gli account: migrazioni 0003-0005 e `SFIDA_SEGRETO` (10/12) | aperta | FUTURO: gli account restano spenti al lancio (G24). Non si tocca. |
| Completamenti «da verificare» del 12-14/12 (schermate, posti compatti, giochi nuovi) | da verificare | Si verificano tutti insieme nella prova sui dispositivi veri; ciò che non va diventa una segnalazione. |

## Fino al lancio, in ordine

| Ordine | Lavoro | Quando | Motivo |
|---|---|---|---|
| 1 | Scelte di Sergio: dominio (PRD-1) e piano di Cloudflare (PRD-2) | 17-18/12 | Tutto il resto aspetta il dominio; il piano decide se il sito regge un lancio che va bene. |
| 2 | Ricevitore Cast: indirizzo nuovo e «Publish» (PRD-3) | 18/12, appena c'è il dominio | È l'unico passo con un tempo d'attesa che non controlliamo (Google). |
| 3 | Pagine vecchie fuori dal build (PRD-4) | 18/12 | Non dipende da nessuno, toglie dal sito un servizio esterno non dichiarato e 600 KB inutili. Prima si fa, più tempo resta per vederlo in produzione. |
| 4 | Bozza dell'informativa corretta (PRD-5) | 18-19/12 | Oggi il sito dice cose non vere sui dati: è il difetto più serio fra quelli già pubblicati. Non serve aspettare Iubenda. |
| 5 | Controlli nel pannello di Cloudflare (PRD-20) | 18/12 | LEG ne ha bisogno per scrivere l'informativa; a Sergio costa mezz'ora. |
| 6 | Monitoraggio e procedura del giorno del lancio (PRD-8), ramo fermo (PRD-18) | 19/12 | Senza, un guasto il 20/12 si scopre dai commenti sotto il post. |
| 7 | Link a privacy, cookie e condizioni (PRD-6) | 19/12, quando LEG dà gli indirizzi | È l'ultimo pezzo che dipende da altri; il lavoro nel codice è piccolo. |
| 8 | Anteprima dei link e dati per i motori (PRD-7) | 19/12 | Il link è ciò che la campagna e gli inviti fanno girare: deve presentarsi bene. |
| 9 | Prova sui dispositivi veri con il dominio nuovo (PRD-9) e su un iPhone (PRD-10) | 19/12 | Per ultima perché deve provare il sito così come sarà il 20/12. Ciò che non passa decide che cosa la campagna può promettere. |
| 10 | Via libera di PRD al coordinatore | 19/12 sera | Una riga per ogni voce bloccante: chiusa con la sua prova, oppure rimandata da Sergio. |

Se Sergio resta sul piano gratuito, fra il punto 4 e il punto 5 entra PRD-11 (contro il computer nel browser quando
il server non apre il tavolo): diventa la difesa principale contro il blocco dei tavoli.

## Le due settimane dopo il lancio (21/12/2026 - 03/01/2027)

| Ordine | Lavoro | Motivo |
|---|---|---|
| 1 | Difetti che fermano una partita, segnalati dalle persone | Vengono prima di tutto. Una partita che si blocca a Natale è una persona persa. |
| 2 | Contro il computer nel browser quando il server non risponde (PRD-11) | Toglie il rischio più grave anche sul piano a consumo e fa giocare chi ha una rete debole. |
| 3 | Limite di frequenza sull'apertura dei tavoli (PRD-14) | Il sito è pubblico e pubblicizzato: la porta aperta va chiusa. |
| 4 | Canale delle segnalazioni nell'app (PRD-17) | Senza, le segnalazioni arrivano solo dai social e senza i dati che servono. |
| 5 | Numeri aggregati delle partite (PRD-16), con il sì di LEG | Per sapere a che cosa si gioca davvero e decidere la roadmap con i fatti. |
| 6 | Reindirizzamento dal vecchio indirizzo (PRD-15) | Dopo la pubblicazione del ricevitore; un solo indirizzo anche per i motori di ricerca. |
| 7 | Correzioni per le TV e per gli iPhone che le segnalazioni indicano | Sono i due mondi mai provati: ci aspettiamo sorprese proprio lì. |
| 8 | Fasi della roadmap ancora «da provare con persone vere»: 3 (tavolata da 10 a Natale), 7 (Briscola chiamata in cinque), 8 (mano lunga sul telefono) | Le feste sono l'occasione: i criteri di accettazione chiedono persone vere, e adesso ci sono. |
| 9 | Peso della pagina (PRD-22) | Solo se le segnalazioni dicono che il primo avvio è lento. |

Restano nel FUTURO, e non si toccano senza una decisione di Sergio: account (fase 9), classifiche (fase 11),
abbinamento fra sconosciuti (fase 10), programma di casa senza Internet (fase 13), pagine per gioco per i motori di
ricerca, negozio e ogni cosa che muove denaro vero (G19, prima un legale).

## Segnalazioni: come si raccolgono e come diventano priorità

**Da dove arrivano**
1. Commenti e messaggi privati sui canali: li legge SOC ogni giorno.
2. Una casella sul dominio (Email Routing di Cloudflare, la apre Sergio) e una voce «Scrivici» in «Come funziona» che
   apre la posta del telefono con l'oggetto già scritto (PRD-17). Nessun modulo e nessun dato tenuto sul server: così
   non si aggiunge un trattamento nuovo. LEG conferma il testo accanto alla voce.
3. Ciò che Sergio sente dalle persone a voce.
4. I segnali senza persone: errori nei log, metriche, comando di controllo (`rischi-tecnici.md`).

**Che cosa si chiede sempre a chi segnala** (SOC ha la frase pronta): che gioco, quante persone, telefono e modello,
TV con marca e anno o Chromecast, che cosa si vedeva, a che ora. Mai il nome vero né altri dati.

**Dove finiscono**: un solo elenco, `docs/organizzazione/consegne/prodotto/segnalazioni.md` (lo apre PRD al lancio),
una riga per segnalazione: data, da dove arriva, gioco, dispositivo, che cosa succede, gravità, stato, commit della
correzione. Senza nomi, senza email, senza testi copiati che fanno riconoscere una persona. I problemi che servono
ad altri agenti vanno anche in bacheca come `problema`, con il modo di ripeterli.

**Come diventano priorità**: ogni mattina il responsabile di prodotto le ordina con quattro gradi.

| Grado | Che cosa vuol dire | Tempo |
|---|---|---|
| 1 | Non si entra, la partita si blocca, una regola è sbagliata, si vede una carta di un altro, un testo sui dati è falso | Si lascia ogni altro lavoro; correzione pubblicata entro 48 ore, con una prova che ripete il difetto |
| 2 | Una strada verso la TV non funziona su un dispositivo diffuso; un gioco è scomodo su un telefono diffuso | Entro la settimana |
| 3 | Fastidi d'aspetto, testi poco chiari | Raccolti e fatti a gruppi, con VIS |
| 4 | Richieste di giochi e funzioni nuove | Contate; ogni lunedì le tre più chieste vanno a Sergio con pro e contro in forma visiva |

Una regola di gioco contestata si controlla sulla fonte prima di cambiare qualcosa
(`docs/gaming-hub/ricerca/regole-da-fonti-accertate.md`): se la persona gioca una variante riconosciuta, diventa una
proposta di `options`, non una correzione.

Ogni venerdì PRD scrive in bacheca un `aggiornamento` con: quante segnalazioni, quante chiuse, i tre problemi più
frequenti, che cosa cambia nell'ordine dei lavori.
