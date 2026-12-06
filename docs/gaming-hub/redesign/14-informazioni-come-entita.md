# 14 · Informazioni come entità

05/12/2026. Base: commit `b41d9b3`. Aggiornato il 06/12/2026 con i correttivi della seconda valutazione (§11). Vale
sopra 00 §4.5 e §6 e sopra 09 §2 dove parlano di dati, date e stati.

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
5. **Un'icona, un significato** in tutto il prodotto: il registro è `SIGNIFICATI` in `apps/hub/src/icons.js`. Le
   icone che stanno sulla stessa schermata (`VICINE`) devono distinguersi a 24 px in scala di grigi: la prova le
   disegna senza browser (`test/hub/icone-grigio.mjs`) e confronta i grigi.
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
| Tavolo | ritmo (backlog 28) | parola sola, solo quando è «calmo». È un'impostazione come il mazzo, non uno stato: i toni dicono come va una cosa. Senza icona perché `CON_VALORE` è pieno (regola 6); il metronomo sta accanto a «Ritmo», dove si sceglie | «Ritmo calmo» | `ritmoTavolo(r)` |
| Partita | quando | giorno e ora, senza icona (l'orologio è la durata) | «oggi, 21:30» · «3 dic, 21:30» | `quandoDato(ts)` |
| Partita | punti | stella + numero e parola | «3 punti» | `punti(n)` |
| Partita | a che punto è | giro + parola e numero, la parola prima; sulla TV accanto al nome del gioco | «smazzata 2 · presa 3 di 10 · si vince a 21» · «mano 4 di 10» | `ui.avanza(st)`, `manoN`, `smazzataN`, `presaN`, `siVinceA` |
| Partita | carte prese | mazzetto steso + numero e «carte prese», anche nella barra del telefono (le due parole una sopra l'altra, accanto al numero); «prese» da sola solo per le prese del Tressette | «11 carte prese» · Tressette «4 prese» | `conta('prese', n, …, { parola: parolaPrese(n) })` |
| Partita | quante ne restano | numero e parola, senza icona | «76 nel sacchetto» · «2 da prendere» | `contaParola(n, parola, voce)` |
| Lega, a fine partita | punti di lega | persona + stella + «+3 punti di lega», uguale su TV e telefono; lo «0» oltre il limite dice perché | «Anna +3 punti di lega» | `righeEsitoLega(st, e)` |
| Partita | conta per la lega | etichetta di stato | «Conta» · «Non conta» · «Annullata» | `stato('conta')` |
| Persona | chi è | pedina con l'iniziale + nome scritto + segni con la parola | «Anna tu · Capotavola» | `persona(p)` |
| Persona | segni | parola con la maiuscola (è un'etichetta), con l'icona solo dove la pedina non la mostra già (il robot è nella pedina del computer: accanto la parola sola); «Scollegato» nel tono errore; «tu» resta minuscolo e non va mai sulla TV | Capotavola, Organizza, Ospite, Computer bravo, Scollegato, Di turno | `segnoPersona(k, parola)`, dentro `persona(p)` e negli altri posti qui sotto |
| Evento | una cosa successa | frase + icona della categoria + ora | «oggi, 20:15 Bruno entra nella lega» | `eventoHTML(e)` |
| Albo d'oro | mese | mese e anno | «dicembre 2026» | `meseLungo(x)` |

Le categorie dello storico sono tre (persone, partite, lega), con le icone persone, carte, coppa.

I segni di una persona si disegnano solo con `segnoPersona()` di `dati.js`, anche dove la persona intera non ci sta:

| Dove | Chi lo mette | Perché non `persona(p)` |
|---|---|---|
| TV in attesa, leghe, «Al tavolo di» | `persona(p)` | — |
| posti della partita (telefono e TV), riga del turno («Tocca a Zia Scollegato»), righe della fine e riepiloghi | `segniPosto(st, seat)` di `frasi.js`, anche dentro `chiRiga()` e `persone()` | pedina e nome li disegna il gioco, ognuno al suo posto |
| ovale del salotto | `pedineHTML()` di `salotto.js`, sul bordo in basso della pedina (`.pedina-segno`) | sotto la pedina c'è il nome e accanto non c'è posto; il nome della pedina dice già il segno al lettore di schermo |

Forma e colore vengono da una regola sola, `.persona-segno.segno-<k>` di `componenti.css`; il posto aggiunge solo misura
e posizione (`.segno-posto`, `.pedina-segno`). `test/hub/tv.test.mjs` controlla che «Scollegato» abbia un colore solo.
«Cambia» sul bordo della propria pedina non è un segno: è un'azione (pillola con il filo d'oro).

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
| errore | `--errore` | Scollegato (anche il segno della persona) |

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
| TV in attesa: chi è seduto | «Anna · capotavola», «computer · bravo» in sigle piccole (26 px) | `persona()`: la pedina nel colore d'arrivo, il nome e i segni con la parola (capotavola, computer bravo, scollegato) |
| TV in attesa: come sta il tavolo | «Al tavolo (2)», «2 di 4», «Si può cominciare: il capotavola dà il via dal telefono» | l'etichetta «Pronti»; se mancano persone «Mancano 3 giocatori» (le parole del telefono) con un posto tratteggiato per ognuno e «o il computer»; «2-4» solo nella fascia del gioco |
| TV in attesa: i tre passi e la striscia del computer | frasi lunghe accanto al numero del passo | la freccia di «entra», un posto vuoto tratteggiato con la matita («Scrivi il tuo nome»), la pedina di chi dà il via; «Le carte restano sui telefoni» con le carte; la frase intera al lettore di schermo |
| Barra della TV in partita | «Tavolo ABCDE» (27 px) | il codice come dato, letto lettera per lettera |
| TV in partita e alla fine | «Tocca ad Anna», «Ancora? Decide Anna» solo testo | la pedina di Anna accanto al nome |
| Lega alla fine della partita, sulla TV | frase «Anna prende 3 punti per la lega» | la persona con la pedina e «+3 punti di lega» (stella), la stessa riga del telefono; «Non conta» come etichetta con il motivo scritto |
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
- `tools/e2e/hub-partita.mjs` (06/12/2026), sul telefono a 360×640 e 412×915 e sulla TV: **nessuna carta copre nomi,
  pedine e contatori** (`copertiDaCarte` di `lib/misure.mjs`: nove punti di ogni scritta, quattro sui bordi, chi sta
  sopra; la usa anche `hub-tavolo.mjs` sulla TV della Briscola); **nomi del tavolo interi** anche sul telefono; **scritte intere** (di lato
  mai fuori dallo schermo; in alto e in basso mai a metà sul bordo del tavolo che scorre); sulla TV **tutto dentro lo
  schermo**, **nessun testo sovrapposto** (anche quando uno copre l'altro) e **nomi interi** (`scrollWidth ≤
  clientWidth`). In più: Tressette e Rubamazzo in quattro e Cucù in cinque sulla TV con i nomi lunghi delle prove dei
  giochi; il Mercante in tre, sei e otto nelle tre fasi (asta, estrazione, carte in vendita), sulla TV e sul telefono
  a 360×640. `tools/e2e/hub-leghe.mjs` fotografa la TV alla fine: la partita che conta e quella che non conta.
- Che cosa c'è nella lista il 05/12/2026 (misurato con `design-check.mjs` e `hub-partita.mjs V V12`): testi della TV
  tra 24 e 28 px (la barra «Tavolo ABCDE», la TV in attesa, i punteggi di Tressette, Scala 40, Scopone e le tabelle);
  `aria-label` senza ruolo (le carte di `cardHTML` e le zone del tavolo di otto giochi); icona + numero nudo (tutti i
  conti `.conta`, la classifica di fine partita, il Mercante in rete); tre nomi di pulsanti (Burraco, Mercante); i
  tondi delle coppie dello Scopone. In `STATICI`: gli `aria-label` senza ruolo in otto `games/*/ui.js`.

## 9. Da verificare con persone (L5)

Non verificato. Da provare con persone oltre i 65 anni e con bambini, su un telefono vero e su una TV:

- persone «2-4» e orologio «15'» senza parola: si capiscono?
- «11 carte prese» accanto all'avversario e nella barra: si capisce che sono le carte vinte, non quelle in mano? E
  «smazzata 2 · presa 3 di 10» accanto al nome del gioco sulla TV?
- «Pozzetto da prendere» e «Burraco da fare» sulla TV, accanto a «2 pozzetti» al centro: si leggono come due cose
  diverse?
- «fino a ven 18 dic» e «ultimo giorno»: si capisce fino a quando si gioca?
- le etichette di stato si distinguono dai pulsanti (nessuno prova a toccarle)?
- il mazzetto steso (`prese`) si distingue dal mazzo da cui si pesca, sulla TV a tre metri?
- sulla TV in attesa, i posti tratteggiati con il «+» e il posto tratteggiato con la matita: si capisce che manca
  qualcuno e che ci si siede scrivendo il nome?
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

## 11. Correttivi della seconda valutazione (06/12/2026)

Due revisori hanno guardato le schermate. Fatto (il numero è quello della loro lista):

- **1, 9, 54 · una forma per dato.** Carte prese: «carte prese» sulla TV, nei posti degli avversari e alla fine,
  «prese» sotto il numero nella barra, «carte» solo per il mazzo. Punti di lega: «+3 punti di lega» con la persona su
  TV e telefono (`righeEsitoLega`), «tu» scritto, «·» tra i dati.
- **2, 5, 6, 16, 52 · niente si copre, niente si taglia.** Scala 40: il contatore sotto il Tallone. Tressette: il
  mazzo nel riquadro; in due la presa sta di lato e il tuo posto a sinistra della presa; in quattro sulla TV la presa
  a 15vh non copre più il nome di chi sta sotto. Rubamazzo: sul telefono la tavola ha la sua fila e il mazzo sta
  accanto al tuo mazzetto; sulla TV i posti in alto e in basso stanno su una riga e la carta giocata accanto alla
  tavola. Briscola: il posto di fronte su una riga, il contatore del mazzo resta nello schermo a 360×640. Cucù: in
  tre la carta a sinistra di pedina, nome e stati.
- **3, 31, 32, 38, 40 · Mercante.** Sul telefono «In vendita», il cartellino sotto la carta, premi bassi. Sulla TV fino a
  6 posti una fila sola; da 7 a 10 due colonne di righe basse; l'etichetta della scena sopra la carta; il lotto di più
  carte in medio; con carte in vendita la carta estratta in medio; «Mercante» sotto il nome.
- **4, 43, 47 · Burraco e Tombola.** Una sola forma di squadra alla fine; pozzetti e burraco come etichette («Preso»,
  «Da fare»); «In palio: quaterna», «76 nel sacchetto».
- **10, 12, 17 · Leghe.** `.riga-lega` senza anello, `.dettagli`, il codice in giallo dappertutto.
- **11, 39, 41 · a che punto è la partita.** La striscia `avanza()` accanto al nome del gioco sulla TV (Scopa, Scopone,
  Tressette, Cucù, Sette e mezzo, Scala 40, Burraco); nella barra del telefono il numero sopra la parola («4 di 10»).
- **13, 14/48, 15, 33, 46, 49, 51.** Accusa del Tressette piatta; etichette con la maiuscola; la matita nel posto vuoto
  del passo 2; i nomi del Cucù vanno a capo sulla TV; i contatori anche a 0; «Vince …» per chi guarda dalla TV.
- **19/45.** Le schermate orfane (prodotte da script che non esistono più) sono tolte dalla cartella delle schermate
  invece di essere rifatte.

Non fatto, con il motivo:

- Il traguardo non ha un'icona: `CON_VALORE` deve restare sotto 12 (§1, regola 6); resta una parola nella striscia.
- La nota dell'anteprima della lega («Il nome si vede in classifica e al tavolo…») resta: dice a chi entra dove finisce
  il suo nome (riservatezza) e la prova delle pagine la chiede.
- Cucù in quattro o più sul telefono a 360×640: i posti sono in tre colonne strette e la griglia scorre (come
  prima); le prove guardano il Cucù in tre.
- Sette e mezzo sul telefono alto meno di 700 px: a mano finita le carte degli altri non si vedono, restano il punteggio
  e l'esito di ognuno. È una scelta: così la tua mano e i pulsanti restano nello schermo.
- Il test con persone oltre i 65 anni e con bambini: **da verificare con persone (L5)** (§9).


## 12. Unione con il ramo pubblicato (06/12/2026)

Il ramo pubblicato, nel frattempo, aveva le barre della rete, la sveglia dello schermo, lo schermo come tavolo che
aspetta la conferma del tavolo, «Rivedi i suggerimenti» e l'avviso per i browser vecchi. All'unione:

- **Restano frasi** (sono messaggi, §5): le barre della rete («Sei senza rete: riprendo appena torna», «Ci sono già 4
  TV: spegnine una»), «Il tavolo non risponde: riprova tra poco.», il motivo accanto a «Prima finisci la partita»,
  l'avviso «Browser troppo vecchio», la conferma «Fatto: alla prossima partita torna la mano…» (con la spunta davanti).
- **Diventano dati**: il codice in «Mi collego al tavolo …» e in «Tavolo non trovato», anche sulla TV (letto lettera
  per lettera); i punti della fine di Briscola anche nella patta in tre («Patta: 50 pari» resta il titolo).
- `conta()` e `contaParola()` tengono la chiave `data-k="conta-<icona>"` del ramo pubblicato: il salto del movimento
  (L1) va al conto che cresce anche con la parola accanto al numero.
- Sulla TV la barra della rete è a 1,1 rem (33 px a 1920×1080) e «Tavolo non trovato» a 28 px: dentro la regola 9.
- Il test con persone resta **da verificare con persone (L5)** (§9).

## 13. Revisione visiva dopo l'unione (06/12/2026)

Due revisori hanno guardato le schermate dopo l'unione. Fatto (il numero è quello della loro lista):

- **1, 2, 3, 4 · telefono a 360 px.** Scopa: il nome in alto resta intero, le pillole vanno sulla riga sotto (prima
  «E…»). Burraco: il centro su una riga, nelle pillole il numero sopra la parola, tolta la scritta «Pozzetti» (la
  pillola dice già «2 pozzetti»). Cucù in tre: le targhette a 13 px, «Mazziere» resta nella sua targhetta. Mercante:
  i conti in colonna, «25 gettoni» intero. Nuova prova: i nomi del tavolo interi anche sul telefono.
- **5, 18 · una parola per le carte vinte.** «carte prese» dappertutto, anche nella barra del telefono (Briscola, Scopa,
  Rubamazzo); «prese» da sola solo per le prese del Tressette. «presa 3 di 10» con l'icona del giro, non con quella
  del mazzetto.
- **6, 7, 8, 21 · la targhetta dice di che cosa parla.** Burraco sulla TV: «Pozzetto preso», «Pozzetto da prendere»,
  «Burraco fatto», «Burraco da fare». Mercante sulla TV: le carte in vendita hanno il nome della figura scritto; se
  due persone hanno la stessa iniziale (Mariangela e Massimiliano) accanto alla pedina c'è anche il nome. Tombola
  sulla TV: «In palio» una volta sola, nella lista dei premi.
- **9, 16 · Briscola sulla TV.** I posti in alto e in basso stanno su una riga: la carta giocata non copre più «carte
  prese» di Bruno. `copertiDaCarte` guarda nove punti di ogni scritta, quattro sui bordi (i cinque punti di prima non
  vedevano la fine della pillola), e `hub-tavolo.mjs` la usa sulla TV.
- **10, 20 · fine del Burraco.** Il segno della coppia resta attaccato alle pedine, a capo vanno solo i nomi; la
  seconda pedina copre meno della prima e l'iniziale si legge.
- **11 · prima la parola.** «mano 4», «mano 4 di 10» anche nella barra del telefono; Scala 40 «21 di 40 punti».
- **12, 27 · TV in attesa.** «oppure apri … e scrivi il codice» scritto sotto il primo passo; senza capotavola «Il
  primo che entra è il capotavola e sceglie il gioco» scritto. Aiuto «Come si fa»: il motivo dello specchio scritto
  («Su questi dispositivi il browser può solo duplicare lo schermo intero»), lo specchio per «questo schermo sulla TV»
  (la TV vuol dire solo la TV), i dispositivi in testo piatto. Con il primo passo su tre righe la striscia del computer
  usciva in basso: fra il salotto e la striscia ora c'è meno spazio, e `hub-tavolo.mjs` controlla che niente esca.
- **13 · leghe e salotto.** «Iscrizioni aperte» con il lucchetto aperto, senza la spunta in più; «Entri come» scritto
  davanti alla tua pedina.
- **14, 31, 25 · TV.** «Mi collego al tavolo …» a 30 px; in partita la barra della rete sta in basso, al posto del
  momento (senza rete è fermo): non copre più il nome del gioco e il tavolo non si sposta (`hub-rete.mjs` lo
  controlla); «Tavolo» scritto davanti al codice; nei riepiloghi
  di fine partita di Scopa e Burraco il totale della partita una volta sola (nella classifica).
- **17 · Tombola, fine sulla TV.** Il nastro «Tombola di Bruno» su una riga (il tetto in vw: in % dipendeva dal nastro
  stesso); «Ancora? Decide Anna» non tocca più il bordo.
- **22, 28 · trasmissione.** Nell'aiuto i dispositivi non sembrano più pulsanti spenti; «iPhone» e «Android» in
  colonna con i loro percorsi. Scopa sulla TV bassa (il telefono in orizzontale come tavolo): sotto i 560 px d'altezza
  righe distanziate e carte a 13vh.
- **24 · Mercante sulla TV.** «Mercante» sta nella riga del nome e va a capo, non copre più la pedina.
- **29 · Cucù.** «−1 vita» è una targhetta piatta (rossa; «+1 vita» verde), diversa dalla pillola delle vite «2 vite».
- **30 · leghe.** Il calendario solo per i giorni (tolto da «promozioni il lunedì»); le pedine dei punti di lega della
  misura di quelle della classifica di fine partita.
- **In più.** Tressette in due a 360×640: nella prima riga dell'avversario la pedina con il nome sotto, i dorsi, la carta
  pescata e l'ultima presa; con un'accusa il mazzo usciva in basso. Sulla TV, in due, i posti in alto e in basso a
  tutta larghezza. La prova dei contrasti non misura il nome del gioco che la barra stretta toglie alla vista apposta
  (`.non-sta`, opacità 0, resta per il lettore di schermo): a 360 px, con due conti a due cifre, «Mercante in rete» non
  ci sta e la prova lo contava come testo senza contrasto.

Scelte diverse dalla proposta dei revisori, con il motivo:

- **5 · «presa 3 di 10», non «mano 3 di 10».** Nel Tressette la presa è la parola delle regole (`games/guide.js`) e
  «mano» negli altri giochi è il giro intero di carte: «mano 3 di 10» avrebbe due significati. Cambia l'icona (il giro).

Non fatto:

- Il test con persone oltre i 65 anni e con bambini: **da verificare con persone (L5)** (§9).
