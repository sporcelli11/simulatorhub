# Desco · strategia di prodotto

Stato: proposta del 03/12/2026, da confermare con l'utente nei punti segnati **DECISIONE**. «Desco» è un nome di
lavoro: prima di usarlo in pubblico va verificato come marchio e come dominio (non fatto).

## 1. Che cos'è

**Un luogo dove chiunque trova il suo gioco, lo apre e gioca dal telefono, mentre la TV diventa il tavolo.**
Non una raccolta di minigiochi e non un casinò: i giochi di carte e da tavolo di sempre, con le loro regole, resi
portatili. Non servono mazzi, tabelloni, fiches, segnapunti: bastano i telefoni e uno schermo.

Frase di posizionamento: *per famiglie e gruppi di amici che vogliono giocare ai giochi che conoscono già, Desco è
il tavolo da gioco che si apre in dieci secondi su qualunque schermo, senza installare niente e senza che nessuno
veda le carte degli altri.*

## 2. Per chi e quando

| Chi | Quando | Che cosa cerca |
|---|---|---|
| Famiglia a più generazioni | pranzo di Natale, domenica | Tombola, Sette e mezzo, Mercante in fiera: tanti giocatori, regole note |
| Gruppo di amici | serata in casa | Briscola, Scopa, Tressette, Burraco in coppia; rivincite veloci |
| Coppia o due amici lontani | sera, online | una partita a Briscola o Burraco con chi non è nella stessa stanza |
| Chi è solo | pausa, viaggio | solitario, o una partita contro il computer |

Primo pubblico: **Italia**. I giochi italiani sono il punto di forza e la cosa che i concorrenti stranieri non hanno.

## 3. Che cosa lo distingue

1. **Due schermi con due compiti.** La TV mostra ciò che è di tutti, il telefono ciò che è tuo. Le carte in mano non
   arrivano mai alla TV né agli altri telefoni (lo garantisce il server, non l'interfaccia).
2. **Dieci secondi per sedersi.** Un codice di cinque lettere o un QR; il nome e basta. Nessun account per giocare.
3. **Regole vere.** Le regole tradizionali, con le varianti regionali da scegliere prima di iniziare. Niente regole
   inventate per comodità. Ogni gioco ha la sua scheda con le fonti.
4. **Un solo tavolo per tre modi di giocare**: insieme nella stessa stanza, a distanza, da soli contro il computer.
5. **Niente denaro, mai.** Dove la tradizione prevede una posta si usano gettoni di gioco senza valore, che non si
   comprano e non si vincono (vedi `ricerca/proprieta-intellettuale.md` e `ricerca/giochi-delle-feste.md`).

## 4. Struttura dell'hub

- **Pagina principale**: come si comincia (ho un codice / apro un tavolo), «Si gioca adesso», poi gli scaffali:
  Giochi delle feste (in cima da dicembre all'Epifania), Carte italiane, Carte dal mondo, Giochi da tavolo, Da soli.
  In seguito: Continua a giocare, I tuoi preferiti, Nuovi.
- **Scheda del gioco**: che cos'è in una riga, giocatori, durata, varianti, «Gioca con gli altri», «Gioca contro il
  computer», regole complete.
- **Tavolo**: salotto (chi c'è, quale gioco, varianti) → partita → risultato → rivincita o altro gioco. Il tavolo
  resta lo stesso per tutta la serata: si cambia gioco senza rifare l'ingresso.
- **Profilo** (fase successiva): nome, avatar, statistiche, amici. **Classifiche** solo per le partite online
  classificate.

## 5. Giochi delle feste

Non è un prodotto a parte: è uno scaffale stagionale. Dal 1° dicembre al 6 gennaio sale in cima e la tovaglia
dell'hub diventa rossa; il resto dell'identità non cambia. Pacchetto minimo per il primo Natale: **Tombola**
(fatta), **Briscola** (fatta), **Sette e mezzo**, **Scopa**, **Mercante in fiera** con figure originali, **Cucù**.

## 6. Opportunità non richieste, che propongo

- **«Serata»**: il tavolo tiene il conto delle vittorie della serata su più giochi (chi ha vinto di più stasera).
  Costa poco, dà un motivo per la rivincita e vale anche senza account.
- **Regole lette in un minuto**: per ogni gioco una spiegazione breve sul telefono mentre si aspetta il via, e il
  «perché non posso giocare questa carta» durante la partita.
- **Posto tenuto dal computer**: se qualcuno deve alzarsi, il computer gioca al suo posto finché torna.
- **Nonni e bambini**: carte grandi, nomi delle carte letti dal lettore di schermo, numeri della tombola annunciati a
  voce (voce originale o sintesi del dispositivo).
- **Tavolo senza TV**: un tablet o un telefono al centro fa da tavolo; i giochi senza carte coperte si possono
  giocare anche passando un solo telefono.

## 7. Come si sostiene (compatibile con la visione)

**Aggiornato il 10/12/2026 (direttiva dell'utente, `docs/DECISIONI.md` G19).** Desco è un prodotto con un potenziale
commerciale: la gratuità di oggi è la strategia di lancio, non una promessa. Costi di gestione bassi (stima in
`ricerca/fattibilita-tecnica.md`). Entrate previste, da accendere per gradi quando lo decide l'utente: negozio di
personalizzazioni, valuta virtuale anche acquistabile, microtransazioni, abbonamento, contenuti premium, pubblicità
non invadente e con ricompensa, eventi e tornei. Unico limite fisso: nessuna posta in denaro sulle partite (legge).
Dettaglio in `08-monetizzazione.md`.

## 8. Decisioni prese da me (reversibili) e decisioni che spettano all'utente

Prese: stesso repository, sport archiviati e non cancellati; pagina principale del sito = hub; nome di lavoro
Desco; nessun account nella prima fase; stato della partita sempre sul server; italiano soltanto.

**DECISIONE dell'utente**:
1. Nome del prodotto (Desco o altro) e dominio.
2. Giochi con puntata (Sette e mezzo, Poker, Blackjack) in un prodotto aperto anche ai minorenni: sì con gettoni
   senza valore, oppure no.
3. Giochi d'autore non tradizionali ma con meccaniche libere (quattro in fila, alcuni solitari): dentro o fuori.
4. «Senza Internet»: accettare che nella prima fase serva la rete per collegarsi (vedi `06-architettura.md` §5).
5. Che cosa fare dei giochi di movimento in `/screen/`: tenerli raggiungibili come archivio o toglierli dal sito.
