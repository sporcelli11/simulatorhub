# Condizioni d'uso di Desco: traccia (17/12/2026)

È una traccia, non un testo legale. Dice che cosa devono coprire le condizioni di un servizio come Desco al lancio
(sito, ospiti, nessun pagamento) e segna con **[LEGALE]** i punti che deve scrivere o rivedere un legale. Le frasi di
esempio servono a far capire il tono: il testo vero si scrive con la skill `scrittura-desco` e si fa rileggere.

**Situazione di oggi.** L'app mostra una pagina «Termini» (`apps/hub/src/conto.js`, `TESTI.termini`, righe 26-32)
marcata come bozza. Su cinque frasi, tre parlano di cose spente: l'account dai 14 anni (riga 27), i Descoin (riga 28),
un solo account a persona (riga 29). Per un ospite non valgono. Proposta per PRD: al lancio la pagina mostra la
versione corta del §3 oppure il link al testo completo; le frasi sull'account tornano con gli account.

## 1. Che cosa devono coprire

| N. | Punto | Che cosa deve dire | Chi lo scrive |
|---|---|---|---|
| 1 | Chi offre il servizio | Nome del titolare, indirizzo, contatto. Se è un'impresa, i dati che la legge chiede a chi offre servizi in rete. | Sergio dà i dati. **[LEGALE]** per che cosa pubblicare se è una persona fisica. |
| 2 | Che cos'è Desco | Giochi di carte e da tavolo tradizionali nel browser; la TV o il computer è il tavolo, il telefono tiene le carte; si gioca da ospiti con un nome e un animale. | LEG |
| 3 | Quanto costa | Oggi si gioca senza pagare. **Nessuna promessa sul futuro**: niente «gratis per sempre», «senza pubblicità», «niente acquisti» (G19). Frase possibile: «Oggi su Desco si gioca senza pagare. Se un giorno alcune cose saranno a pagamento, lo dirà Desco prima, in modo chiaro.» | LEG, poi **[LEGALE]** |
| 4 | Nessuna posta in denaro | Su Desco non si gioca con denaro. I gettoni di una partita nascono e finiscono con la partita, non si comprano e non si cambiano in niente. Vietato usare Desco per organizzare giochi con una posta vera. | **[LEGALE]**: è il punto che tocca il codice penale e le norme sul gioco. |
| 5 | Chi può giocare | Da ospite si gioca a qualunque età. Sotto i 14 anni insieme a un adulto di casa. L'account, quando ci sarà, dai 14 anni. | **[LEGALE]**: minori, responsabilità dei genitori, gioco a distanza. |
| 6 | Come ci si comporta | Nomi non offensivi e che non siano quelli di un'altra persona; niente insulti con le reazioni; non barare con programmi o accordi; non disturbare i tavoli altrui; non provare a forzare il servizio. | LEG |
| 7 | Che cosa può fare chi apre il tavolo | Il capotavola può cambiare un nome, togliere un posto, spegnere le reazioni (G14). Chi apre una lega la può cancellare. | LEG (verificare con PRD che descriva ciò che il codice fa) |
| 8 | Che cosa può fare Desco | Chiudere un tavolo o rifiutare un nome che viola le regole; cambiare, sospendere o chiudere il servizio o un gioco. | **[LEGALE]** per i limiti di questa libertà verso i consumatori. |
| 9 | Regole dei giochi e correttezza | Le regole sono quelle tradizionali, con le varianti scelte prima della partita. A fine partita chiunque può controllare il mazzo sigillato (G13). Nessuna garanzia che una partita non si interrompa. | LEG |
| 10 | Disponibilità | Il servizio è offerto così com'è: può fermarsi, una partita può andare persa, i tavoli si cancellano da soli dopo 6 ore senza nessuno. Il cammino dell'ospite sta sul telefono e si perde se si cancellano i dati del browser. | LEG, poi **[LEGALE]** |
| 11 | Limiti di responsabilità | Fin dove risponde chi offre un servizio senza corrispettivo a un consumatore. | **[LEGALE]**: le clausole che limitano la responsabilità verso i consumatori sono le prime a essere dichiarate nulle se scritte male. |
| 12 | Proprietà intellettuale | Disegni, carte, testi, nome e logo di Desco sono di chi offre il servizio. I caratteri hanno la licenza SIL Open Font License 1.1. I giochi tradizionali non sono di nessuno. Chi gioca può fare schermate e video delle sue partite e condividerli. | LEG, **[LEGALE]** per la licenza d'uso |
| 13 | Servizi di altri | La TV si può collegare con Google Cast o con AirPlay, che sono servizi di Google e di Apple con le loro condizioni. Desco non è legato a nessuno dei due. | LEG |
| 14 | Dati personali | Rimando all'informativa (Iubenda). Le condizioni non ripetono l'informativa. | LEG |
| 15 | Segnalazioni e contatti | Un indirizzo email per segnalare un nome offensivo, un problema o una violazione di diritti. | Sergio (email). **[LEGALE]**: se e come si applica a Desco il regolamento sui servizi digitali (punto di contatto, segnalazioni). |
| 16 | Modifiche | Come e quando cambiano le condizioni, con la data dell'ultima versione in cima. | **[LEGALE]** |
| 17 | Legge e giudice | Legge italiana; per i consumatori il giudice del luogo dove vivono. | **[LEGALE]** |

## 2. Punti che arrivano dopo (non per il lancio)

Si scrivono solo quando la cosa si accende, e tutti con un legale:

- **Account**: età minima di 14 anni, un account a persona, chiusura e cancellazione, sospensione per comportamento.
- **Classifiche e leghe pubbliche**: nomi visibili a tutti, esclusione di chi si accorda con altri.
- **Descoin**: che cosa sono, che non hanno valore in denaro, che non si cambiano in denaro né in premi veri, che cosa
  succede al saldo se l'account si chiude.
- **Acquisti, abbonamenti, contenuti a pagamento**: prezzi, recesso, rimborsi, minori di 18 anni, regole dei negozi
  delle app.
- **Pubblicità ed eventi con premi**: consenso, concorsi a premio.

## 3. Versione corta per la pagina «Termini» al lancio (proposta, da rivedere)

Cinque frasi, tutte vere oggi per un ospite:

1. «Su Desco si gioca dal browser, senza account: scegli un nome e un animale.»
2. «Non si gioca con denaro. I gettoni di una partita finiscono con la partita.»
3. «Scegli un nome che non offende nessuno. Chi apre il tavolo può cambiare un nome o togliere un posto.»
4. «Se hai meno di 14 anni, gioca insieme a un adulto di casa.»
5. «Le regole sono quelle tradizionali. A fine partita puoi controllare il mazzo.»

Sotto, il link alle condizioni complete e all'informativa.

## 4. Come si pubblicano

- Il piano Advanced di Iubenda genera anche i termini: costa di più e la spesa è di Sergio. In alternativa il testo lo
  scrive un legale da questa traccia e sta in una pagina del sito.
- Al lancio da ospiti non c'è una casella da spuntare: le condizioni si leggono dal link. Se basti per renderle
  vincolanti è una domanda **[LEGALE]**. Con gli account la casella c'è già (`conto.js` riga 107).
- Ogni versione ha una data; le versioni vecchie restano in Git.
