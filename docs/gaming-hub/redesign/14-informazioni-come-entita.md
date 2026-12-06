# 14 · Informazioni come entità

05/12/2026. Base: commit `b41d9b3`. Vale sopra 00 §4.5 e §6 e sopra 09 §2 dove parlano di dati, date e stati.

Le richieste dell'utente:

> «nelle grafiche prevedi utilizzo di icone, categorie o label per informazioni testuali come tempo, data, ora, che
> vedo che stai continuando a scrivere informazioni estese riempiendo di testo queste scene.»
>
> «applica questa procedura a tutte le informazioni: pensa le informazioni come entità e usa etichette o informazioni
> visive per ridurre la presenza di testo lungo che invece serve solo per titoli, descrizioni e regole.»

La valutazione della proposta («buona con correttivi») è vincolante: i correttivi sono le regole del §1.

## 1. Le regole

Ogni informazione è una cosa (un'**entità**: gioco, lega, partita, persona, evento) con i suoi **attributi**. Ogni
attributo ha **una** forma visiva, la stessa in tutto il prodotto, disegnata da una sola funzione (`dati.js`,
`formati.js`).

1. **La parola o il valore si vedono sempre**; l'icona li accompagna, non li sostituisce.
2. **Icona + solo numero** soltanto per le due convenzioni delle scatole dei giochi: persone «2-4» e orologio «15'».
   Con ogni altra icona il numero ha la sua parola («5 iscritti», «3 punti»).
3. **Niente pallini di stato.** Lo stato è un aggettivo di una o due parole, sempre dello stesso colore, e non si tocca.
4. **Le scadenze hanno sempre il verso**: «fino a ven 18 dic», «ultimo giorno». Mai «mezzanotte» (è il primo minuto
   del giorno, non l'ultimo). Si calcolano da `fine - 1`. La chiusura esatta si scrive **una volta sola**, nella
   pagina della lega: «fino alle 23:59 di venerdì 18 dicembre».
5. **Un'icona, un significato** in tutto il prodotto: il registro è `SIGNIFICATI` in `apps/hub/src/icons.js`.
6. **Meno di 12 icone accanto a un valore** (`CON_VALORE`): le altre stanno solo accanto a una parola.
7. **Un dato compare una volta sola per schermo.**
8. **Restano frasi**: righe dello storico, condizioni, motivi, regole, errori, conferme (§5).
9. **TV**: i testi che informano sono di almeno 28 px a 1920×1080.
10. **Chip solo per azioni e filtri**; le etichette non prendono il focus e non sembrano da toccare.
11. **Lettore di schermo**: nomi in parole intere; il nome di un collegamento o di un pulsante comincia con il testo
    che si vede; mai `aria-label` su `p`, `span`, `div` senza ruolo (§6).
12. Il test con persone oltre i 65 anni e con bambini è **da verificare con persone (L5)** (§9).

## 2. Entità, attributi, forma

| Entità | Attributo | Forma (una sola) | Esempio | Funzione |
|---|---|---|---|---|
| Gioco | persone | persone + cifre negli elenchi; parole nella pagina del gioco | «2-4» · «2, 3 o 4 giocatori» | `giocatori(g, { lunga })` |
| Gioco | durata | orologio + minuti; «circa» nella pagina del gioco | «15-25'» · «circa 15-25 minuti» | `durata(g, { lunga })` |
| Gioco | mazzo | carte + nome del mazzo | «Mazzo napoletano» | `{ ico: 'carte', valore }` |
| Lega | iscritti | persone + numero e parola | «5 iscritti» | `iscritti(n)` |
| Lega | scadenza | calendario + «fino a …» | «fino a ven 18 dic» · «ultimo giorno» | `scadenzaLega(l)` |
| Lega | stato | etichetta di stato | «In corso» · «Finita» | `stato('finita')` |
| Lega | iscrizioni | etichetta di stato | «Iscrizioni aperte» · «Iscrizioni chiuse» | `stato('iscrizioni-chiuse')` |
| Lega, tavolo | codice | lettere spaziate, senza icona | «RFRSCA» | `codice(c, { di })` |
| Partita | quando | giorno e ora, senza icona (l'orologio è la durata) | «oggi, 21:30» · «3 dic, 21:30» | `quandoDato(ts)` |
| Partita | punti | stella + numero e parola | «3 punti» | `punti(n)` |
| Partita | conta per la lega | etichetta di stato | «Conta» · «Non conta» · «Annullata» | `stato('conta')` |
| Persona | chi è | pedina con l'iniziale + nome scritto + segni con la parola | «Anna tu · capotavola» | `persona(p)` |
| Persona | segni | parola, con l'icona solo dove ne ha una | capotavola, organizza, ospite, computer, non collegato, di turno | `persona(p)` |
| Evento | una cosa successa | frase + icona della categoria + ora | «oggi, 20:15 Bruno entra nella lega» | `eventoHTML(e)` |
| Albo d'oro | mese | mese e anno | «dicembre 2026» | `meseLungo(x)` |

Le categorie dello storico sono tre (persone, partite, lega), con le icone persone, carte, coppa.

## 3. Forme e misure

| Forma | Classe | Telefono | TV 1920×1080 | Aspetto |
|---|---|---|---|---|
| dato | `.dato` in `.dati-riga` | 15 px (`--fs-2`), icona 1,15 em d'oro | 28 px | niente fondo, niente bordo, cursore normale |
| stato | `.stato-etichetta.tono-*` | 15 px | 28 px | rettangolo piatto (raggio 8), fondo incassato, niente filo d'oro né spessore |
| persona | `.persona` | nome 17 px (`--fs-3`), segni 15 px | 32 e 28 px | pedina 36 px (58 nell'ovale) |
| riga dello storico | `.storia` | 15 px | 28 px | una frase; l'ora in grassetto chiaro |
| chip (azioni, filtri) | `.chip` | 18 px, 48 px d'altezza | — | pillola con il filo d'oro: si tocca |

I toni dello stato (colori fissi, ≥ 4,5:1 sul panno e sull'incasso):

| Tono | Colore | Stati |
|---|---|---|
| ok | `--ok` (salvia) | In corso, Iscrizioni aperte, Conta, Pronti (la TV in attesa) |
| attenzione | `--attenzione-testo` (oro chiaro) | Iscrizioni chiuse, In attesa, Pieno |
| spento | `--testo-2` | Finita, Non conta, Annullata, In arrivo |
| errore | `--errore` | Non collegato |

La scheda del catalogo (`.gioco-dati`) è la stessa fila di dati con le misure della scheda (14 px) ed è nascosta al
lettore di schermo, perché la frase intera sta nel nome del collegamento.

## 4. Il tempo (`apps/hub/src/formati.js`)

Sempre all'ora di Roma, con Intl it-IT ricomposto a mano (i browser delle TV non mettono sempre gli stessi
separatori). Due forme per ogni dato: breve sullo schermo, per esteso per il lettore di schermo. Ore a 24 ore.

| Funzione | Breve | Per esteso |
|---|---|---|
| `giornoBreve` / `giornoLungo` | «ven 18 dic» | «venerdì 18 dicembre» |
| `data` / `dataLunga` | «18 dic», «18 dic 2025» | «18 dicembre» |
| `ora` | «21:30», «00:00» | — |
| `quando` / `quandoVoce` | «oggi, 21:30», «ieri, 21:30», «3 dic, 21:30» | «oggi alle 21:30» |
| `mese` / `meseLungo` / `nomeMese` | «dic 2026» | «dicembre 2026», «dicembre» |
| `minuti` / `minutiVoce` | «15-25'» | «circa 15-25 minuti» |
| `scadenza(l, now)` | `breve`: «fino a ven 18 dic», «ultimo giorno», «fino alle 23:30», «fino a domani, 23:30» | `voce`; `esatta`: «fino alle 23:59 di venerdì 18 dicembre» |

- «Oggi», «ieri», «domani» sono giorni di calendario: col cambio dell'ora un giorno dura 23 o 25 ore (prima `leghe.js`
  toglieva 24 ore e la domenica del cambio di marzo diventava «sabato»).
- La scadenza parte da `fine - 1`: `fine` è il primo istante in cui la lega non conta più (la mezzanotte di Roma che
  apre il giorno dopo; per «una serata» 24 ore dalla creazione). Conta il momento in cui la partita finisce e il
  tavolo la consegna alla lega (`registra()` in `packages/leghe/src/privata.js`).
- `scadenza()` dà `null` quando la lega non è in corso: lo dice l'etichetta «Finita».

## 5. Che cosa resta testo

- Titoli, descrizioni dei giochi, regole.
- Condizioni («Conta la partita con almeno due persone della lega»), motivi («Ora non puoi giocarla»), errori,
  conferme prima di un'azione che non si annulla.
- Le righe dello storico: chi ha fatto che cosa a chi. Al massimo un'icona di categoria davanti, tre categorie.
- La chiusura esatta della lega, una volta sola nella sua pagina.

## 6. Lettore di schermo

- **Parole intere**: «2-4» si legge «2, 3 o 4 giocatori», «ven 18 dic» si legge «venerdì 18 dicembre», il codice
  lettera per lettera. Il testo per l'orecchio è una `.solo-voce` (nascosta alla vista); il valore breve è
  `aria-hidden`. Mai `aria-label` su `p`, `span`, `div` senza ruolo: ARIA non dà un nome a quegli elementi.
- **Il nome comincia con il testo visibile** (WCAG 2.5.3): «Telefoni: cambia modo», «Briscola ABCDE: torna al
  tavolo», «TV: con la TV».
- Le icone sono `aria-hidden`; le carte che fanno da decorazione accanto a un nome anche.
- Le etichette non prendono il focus. Dentro un collegamento che ha già la frase intera nel nome la fila dei dati è
  `aria-hidden` (`datiHTML(…, { nascosta: true })`).

## 7. Prima → dopo (dal censimento)

| Dove | Prima | Dopo |
|---|---|---|
| Pagina della lega | «Finisce venerdì 18 dicembre a mezzanotte» | «Fino alle 23:59 di venerdì 18 dicembre» (una volta); negli elenchi «fino a ven 18 dic», l'ultimo giorno «ultimo giorno» |
| Lega di una serata | «Si chiude sabato 19 dicembre alle 23:30» | «fino alle 23:30» (oggi), «fino a domani, 23:30»; per intero «Fino alle 23:30 di sabato 19 dicembre» |
| Lega sempre aperta | «Classifica di dicembre: si chiude giovedì 31 dicembre» | «Classifica di dicembre: fino alle 23:59 di giovedì 31 dicembre»; breve «fino a gio 31 dic» |
| Ultime partite, storico | «ieri, 21:30» sbagliato la domenica del cambio dell'ora | giorni di calendario; di un altro anno «3 dic 2025, 21:30» |
| Pagina del gioco | il lettore di schermo leggeva «2-4» | «2, 3 o 4 giocatori», «circa 10 minuti», «Mazzo napoletano», ognuno con la sua icona |
| Chip del modo | «Telefoni» letto «Ognuno dal suo telefono: cambia modo» | «Telefoni: cambia modo» |
| Codice della lega e della TV | `<p aria-label="Codice …">` | il codice `aria-hidden` e il testo nascosto «Codice della lega: R F R S C A» |
| TV in attesa: chi è seduto | «Anna · capotavola», «computer · bravo» in sigle piccole (26 px) | `persona()`: la pedina nel colore d'arrivo, il nome e i segni con la parola (capotavola, computer bravo, non collegato) |
| TV in attesa: come sta il tavolo | «Al tavolo (2)», «2 di 4», «Si può cominciare: il capotavola dà il via dal telefono» | l'etichetta «Pronti»; se mancano persone «Mancano 3 giocatori» (le parole del telefono) con un posto tratteggiato per ognuno e «o il computer»; «2-4» solo nella fascia del gioco |
| TV in attesa: i tre passi e la striscia del computer | frasi lunghe accanto al numero del passo | la freccia di «entra», la pedina con il «?», la pedina di chi dà il via; «Le carte restano sui telefoni» con le carte; la frase intera al lettore di schermo |
| Barra della TV in partita | «Tavolo ABCDE» (27 px) | il codice come dato, letto lettera per lettera |
| TV in partita e alla fine | «Tocca ad Anna», «Ancora? Decide Anna» solo testo | la pedina di Anna accanto al nome |
| Lega alla fine della partita, sulla TV | frase «Anna prende 3 punti per la lega» | la persona con la pedina e «+3 punti» (stella); «Non conta» come etichetta con il motivo scritto |
| Aiuto «Come si fa» (TV) | due paragrafi per ogni modo | i dispositivi come etichette, lo schema con le icone, TV «il tavolo» · carte «le tue carte qui», i percorsi «Centro di Controllo › Duplica schermo» |
| Telefono in verticale sulla pagina della TV | «Gira lo schermo» in un `::before` del CSS | un elemento vero con l'icona della TV |
| Classifica della lega | la corona sul primo | niente corona: la corona è di chi decide (capotavola, chi organizza) |
| Fine della partita | «Ti siedi alla prossima» con la corona | con la clessidra |
| Burraco | la corona accanto a «Burraco» | l'icona del burraco (sette carte) |
| Natale | la stellina delle feste uguale alla stella dei punti | stellina a quattro punte (`feste`), stella dei punti a cinque |
| Carte prese (Briscola, Scopa, Tressette, Rubamazzo) | la stessa icona delle carte in mano | il mazzetto steso (`prese`), diverso dal mazzo dritto |
| Salotto di chi non è capotavola | il gioco in un chip che non si tocca | un'etichetta senza filo d'oro |
| Barra della lega che si apre | il codice in un chip | un dato |

## 8. Controlli e lista da convertire

- `test/hub/informazioni.test.mjs`: registro delle icone (un significato, disegni diversi, ogni icona usata esiste),
  `CON_NUMERO` e `CON_VALORE`, formati (23:59, 00:00, cambio dell'ora di marzo e di ottobre, serata, sempre aperta),
  nessuna data formattata a mano fuori da `formati.js`, mai «mezzanotte», i pezzi di `dati.js`, al massimo tre
  categorie, stati di una o due parole, i conteggi statici.
- `tools/e2e/lib/misure.mjs`: `problemi()` segnala anche `testo TV di … < 28`, `aria-label senza ruolo`, `nome che non
  comincia dal testo visibile`, `icona e numero nudo`, `icona fuori dal vocabolario dei valori`, `chip che non si
  tocca`, `etichetta che si tocca`, `pallino senza parola`, `«mezzanotte» in un testo`.
- `tools/e2e/lib/da-convertire.mjs`: **`DA_CONVERTIRE`** (i posti già noti nelle pagine, che `problemi()` conta ma non
  segnala), **`STATICI`** (i conteggi nei file, che non possono crescere), `ECCEZIONI` (con il motivo). Chi converte
  uno schermo toglie le sue righe e abbassa i numeri: **la lista deve arrivare vuota**. Non si aggiungono righe.
  Per vedere tutti i posti di uno schermo (i controlli ne stampano quattro): `MISURE_ENTITA=/percorso/elenco.jsonl`
  davanti al comando e2e scrive una riga per ogni posto trovato, anche quelli della lista.
- Che cosa c'è nella lista il 05/12/2026 (misurato con `design-check.mjs` e `hub-partita.mjs V V12`): testi della TV
  tra 24 e 28 px (la barra «Tavolo ABCDE», la TV in attesa, i punteggi di Tressette, Scala 40, Scopone e le tabelle);
  `aria-label` senza ruolo (le carte di `cardHTML` e le zone del tavolo di otto giochi); icona + numero nudo (tutti i
  conti `.conta`, la classifica di fine partita, il Mercante in rete); tre nomi di pulsanti (Burraco, Mercante); i
  tondi delle coppie dello Scopone. In `STATICI`: gli `aria-label` senza ruolo in otto `games/*/ui.js`.

## 9. Da verificare con persone (L5)

Non verificato. Da provare con persone oltre i 65 anni e con bambini, su un telefono vero e su una TV:

- persone «2-4» e orologio «15'» senza parola: si capiscono?
- «fino a ven 18 dic» e «ultimo giorno»: si capisce fino a quando si gioca?
- le etichette di stato si distinguono dai pulsanti (nessuno prova a toccarle)?
- il mazzetto steso (`prese`) si distingue dal mazzo da cui si pesca, sulla TV a tre metri?
- sulla TV in attesa, i posti tratteggiati con il «+» e la pedina con il «?»: si capisce che manca qualcuno e che
  ci si siede scrivendo il nome?
- «Pronti» sulla TV: si capisce che si può cominciare e chi dà il via?

## 10. Come si usano i pezzi

```js
import { dato, datiHTML, giocatori, durata, iscritti, scadenzaLega, quandoDato, codice, punti, stato, persona, eventoHTML, CATEGORIA_STORICO_LEGA } from './dati.js';
import { quando, scadenza, giornoBreve, meseLungo } from './formati.js';

datiHTML([giocatori(g), durata(g)], { classe: 'gioco-dati', nascosta: true }); // scheda del catalogo
datiHTML([iscritti(l.membri), scadenzaLega(l)]);                             // riga di una lega
dato(codice(l.code, { di: 'della lega' }));                                  // «RFRSCA», letto lettera per lettera
stato(l.stato === 'finita' ? 'finita' : 'in-corso');
persona({ nome: 'Anna', colore: 1, capo: true, io: true });
eventoHTML({ categoria: CATEGORIA_STORICO_LEGA[s.cosa], frase, at: s.at });
scadenza(l).esatta;   // «fino alle 23:59 di venerdì 18 dicembre»: una volta sola, nella pagina della lega
```
