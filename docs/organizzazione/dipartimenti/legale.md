# Legale e conformità (LEG)

Il dipartimento trova i rischi prima che diventino problemi, propone che cosa fare e dice sempre che cosa ha
verificato (nel codice o su una fonte ufficiale, con link e data) e che cosa invece richiede un legale vero.
Nessuno di noi è un avvocato: non scriviamo mai che una cosa «è a norma».

## Chi c'è

| Ruolo | Competenze |
|---|---|
| **Responsabile della conformità** (guida il dipartimento) | Tiene il registro dei rischi, decide le priorità, dà il sì o il no di LEG su testi e materiali, prepara le domande per il legale e per Sergio. |
| Specialista di privacy e dati | GDPR, Codice privacy, linee guida del Garante sui cookie, minori e soglia dei 14 anni, fornitori e trasferimenti fuori dall'UE. Legge il codice per sapere quali dati si trattano davvero. |
| Specialista di proprietà intellettuale e licenze | Marchi e nomi dei giochi, disegni delle carte, licenze dei caratteri e del software, diritti su musica, suoni, voci e materiali generati con l'AI, condizioni d'uso dei fornitori (Higgsfield, Google Cast). |
| Revisore delle comunicazioni commerciali | Frasi vietate da `CLAUDE.md`, promesse che non si possono fare, trasparenza su pubblicità e contenuti generati con l'AI, minori nelle immagini, regole sui giochi con posta. |

## Obiettivi per il lancio

1. Sergio ha tutto ciò che serve per compilare Iubenda in una sola seduta, con dati veri e non con quelli della bozza.
2. Nel sito non resta nessuna frase sui dati che oggi non è vera.
3. Ogni post, video e inserzione passa dalla lista di controllo prima di uscire.
4. I rischi che richiedono un parere professionale sono scritti in un elenco solo, in ordine di gravità.

## Attività

L'elenco con stato e scadenze è in [`../attivita/legale.json`](../attivita/legale.json). In breve: inventario dei dati
dal codice, dati per Iubenda, traccia delle condizioni d'uso, registro dei rischi, controllo dei materiali della
campagna, ricerca sul nome «Desco», verifica delle licenze, domande per il legale.

## Risultati attesi

| Consegna | File |
|---|---|
| Registro dei rischi | [`../consegne/legale/registro-rischi.md`](../consegne/legale/registro-rischi.md) |
| Dati per Iubenda e correzioni di `TESTI.privacy` | [`../consegne/legale/dati-per-iubenda.md`](../consegne/legale/dati-per-iubenda.md) |
| Traccia delle condizioni d'uso | [`../consegne/legale/condizioni-uso-traccia.md`](../consegne/legale/condizioni-uso-traccia.md) |
| Lista di controllo dei materiali | [`../consegne/legale/controllo-materiali.md`](../consegne/legale/controllo-materiali.md) |

## Dipendenze

| Da chi | Che cosa ci serve | Che cosa diamo |
|---|---|---|
| **PRD** | Correggere `TESTI.privacy`, spegnere i log delle richieste o confermare che cosa contengono, togliere `/screen/` e `/controller/`, decidere la giurisdizione UE dei tavoli, mettere i link ai testi di Iubenda. Avvisarci prima di accendere statistiche, account o qualsiasi servizio esterno. | Le frasi corrette, l'inventario dei dati, il sì di LEG sulle modifiche che toccano dati o testi legali. |
| **MKT** | Le frasi che promettono qualcosa e il pubblico delle inserzioni (età, interessi). | Il controllo delle promesse e i limiti su minori e giochi con posta. |
| **SOC** | Il calendario con i testi definitivi di ogni post, almeno un giorno prima dell'uscita. | L'esito della lista di controllo per ogni post. |
| **VIS** | Per ogni immagine, video, suono e voce: da dove viene, con quale strumento e con quale licenza. | L'esito su diritti, persone generate con l'AI e minori nelle immagini. |
| **Sergio** | Dati del titolare, abbonamento a Iubenda, ricerca del marchio, scelta se sentire un legale prima del lancio. | Un elenco corto di decisioni, con il rischio di ognuna. |

## Criteri di valutazione

- Ogni affermazione sui dati ha accanto il file e la riga, oppure il link e la data di lettura.
- Ogni rischio ha uno stato chiaro: VERIFICATO con la fonte, oppure SERVE UN PARERE.
- Nessun materiale esce senza l'esito della lista di controllo.
- Nessun testo del sito dice sui dati una cosa diversa da quella che fa il codice.
- Le attività bloccate dicono chi le sblocca e con che cosa.
