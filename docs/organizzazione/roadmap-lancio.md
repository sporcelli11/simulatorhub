# Roadmap comune del lancio

Scritta il 17/12/2026 dal coordinamento, sui piani consegnati dai cinque dipartimenti. Le attività, con stato e
scadenza, stanno in `attivita/*.json` e si vedono nel cruscotto (`npm run org:cruscotto`): qui c'è l'ordine e il
perché. Se questa pagina e i file delle attività non dicono la stessa cosa, valgono i file.

## Che cosa vuol dire «lanciare»

Il sito di Desco raggiungibile sul suo dominio, con un'informativa vera, e il primo post sui canali. Niente app negli
store (G24), account spenti.

## Il cammino critico

Tutto passa da poche scelte di Sergio. Finché mancano, i dipartimenti preparano ma non possono chiudere.

1. **Ricerca del nome «Desco» tra i marchi** (COORD-5), poi **dominio** (COORD-1 → PRD-1). Dal dominio dipendono i
   profili (SOC-6, SOC-7), i video con l'indirizzo (VIS-7), il ricevitore Cast (PRD-3), l'anteprima dei link (PRD-7).
2. **Titolare del trattamento e Iubenda** (COORD-2, COORD-4 → LEG-5, LEG-6, LEG-7 → PRD-6).
3. **Informativa nell'app corretta e pagine vecchie tolte** (COORD-10 → PRD-5, PRD-4). Non dipendono dal dominio:
   si possono fare subito.
4. **Piano di Cloudflare** (COORD-3 → PRD-2). Con il piano gratuito PRD stima circa 450 partite di Briscola al
   giorno: prima del primo post va deciso.
5. **Tre video rimontati** (VIS-7), controllati da LEG guardando i file (LEG-13), poi **primo post** (SOC-10).

## Giorno per giorno

| Giorno | Che cosa deve essere chiuso | Chi |
|---|---|---|
| gio 17/12 | Organizzazione avviata, primo giro di tutti i dipartimenti, passi 1 e 2 della produzione | COORD, tutti, VIS |
| ven 18/12 | Scelte di Sergio (marchio, dominio, titolare, Cloudflare, Iubenda, via a PRD-4 e PRD-5); pagine vecchie tolte; informativa corretta; controlli nel pannello di Cloudflare | Sergio, PRD, LEG |
| sab 19/12 | Dominio collegato; ricevitore Cast aggiornato; link legali nell'app; anteprima dei link; profili aperti; tre video rimontati e controllati; prova su telefoni e TV veri; ramo di produzione fermo dalla sera | PRD, LEG, SOC, VIS, Sergio |
| dom 20/12 | Primo post «Come si comincia» (se tutto il 19 è chiuso; altrimenti si sposta, non si pubblica a metà) | SOC |
| 21-24/12 | Uscite 2, 3 e 4; risposte ai commenti; numeri ogni giorno; contro il computer nel browser se si resta sul piano gratuito | SOC, MKT, PRD |

## Serve per lanciare, subito dopo, più avanti

- **Serve per lanciare**: le attività con `fase: lancio`. Le più pesanti: PRD-1…10, PRD-18, PRD-20; LEG-4…9,
  LEG-13; SOC-6…10; VIS-7, VIS-11; le scelte COORD-1…10.
- **Subito dopo il lancio** (`dopo`): limite di frequenza sui tavoli (PRD-14), contatori anonimi (PRD-16 con il sì di
  LEG-20), canale delle segnalazioni (PRD-17), lettura dei numeri (MKT-10…12), film 2, 3 e 4 (VIS-10).
- **Più avanti** (`futuro`): account, classifiche e Descoin con il loro pacchetto legale (LEG-24), monetizzazione
  (LEG-25, MKT-14: decide Sergio, G19), pagine per gioco per i motori di ricerca (PRD-21), inserzioni (SOC-22).

## Che cosa non si promette al lancio

Finché la prova non c'è, nessun materiale dice: «funziona su iPhone» (PRD-10), «collega la TV dal telefono» (PRD-3),
«i dati stanno in Europa» (PRD-23), un numero di giochi non confermato da PRD il giorno del post. Sul prezzo vale solo
la frase che LEG e Sergio approvano (MKT-5, LEG-12).

## Come si tiene aggiornata

Chi chiude o ferma un'attività cambia lo `stato` nel suo file e scrive in bacheca. Il coordinatore rilancia
`npm run org:controlla` (fallisce se un dato non torna) e `npm run org:cruscotto`.
