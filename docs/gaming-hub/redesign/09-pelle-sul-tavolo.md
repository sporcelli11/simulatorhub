# 09 · La pelle «Sul tavolo»: più gioco, meno da leggere (G9)

Stato: **decisa dall'utente il 04/12/2026** (G9 in `docs/DECISIONI.md`), scelta fra due direzioni mostrate su quattro
schermi del telefono con le carte vere nella pagina privata «Stile di gioco» (A «Sul tavolo», scelta; B «Sala giochi»).
Richiesta: «Troppi testi e poche icone, non sembra un gioco ed è tutto molto da leggere, comprese schermate varie.
[…] Sistema anche gli spazi considerando che è tutto molto attaccato».

Vale **sopra** `05-design-system.md` e `00-direzione-creativa.md` §4 dove dicono altro (superficie crema del menu,
carattere dei titoli, pulsanti, spazi). Non cambia il percorso di `08-storie-e-percorso.md`: cambia la faccia.

## 1. In una riga

Tutto succede **sul panno verde**: il modo si sceglie da una mano di tre carte, i giochi sono mazzi con le loro figure,
le persone sono pedine intorno a un tavolo ovale, i pulsanti hanno spessore come gettoni. **Icone al posto delle frasi,
spazi doppi rispetto a oggi.**

## 2. Regole dei testi (misurabili)

> Dal 23/12/2026 (G36) questi numeri dicono quando una schermata va rivista e **non autorizzano a troncare una frase**:
> prima viene l'italiano corretto e completo. Le regole complete stanno nella skill `scrittura-desco`.

1. **Un'azione = un'icona + poche parole, di norma due o tre** («Invita», «Regole», «Collega la TV», «Via!»). Mai frasi nei pulsanti.
2. **Niente paragrafi di spiegazione sugli schermi.** Le spiegazioni vanno nel foglio «?» (aiuto) o nelle regole.
   Una sola riga di stato per schermo (es. «Tocca a te», «2 di 4»).
3. **I numeri hanno un'icona, non una frase**: «2-4» con l'icona delle persone, «15'» con l'orologio, «12» con le carte,
   «1» con la scopa. Mai «12 carte prese», «Giocatori: 2-4».
4. **Titoli di schermo brevi, di norma entro tre parole**, a domanda quando si sceglie («Come giocate?», «Che gioco?»).
5. **Tetto di parole visibili per schermo del telefono** (prova automatica, testo visibile senza aprire fogli):
   Inizio ≤ 15 · Che gioco ≤ 40 (con i nomi dei giochi) · Tavolo ≤ 20 · Partita ≤ 12 · Fine ≤ 20. Si misura prima e
   dopo e si scrive nel diario. Nel tavolo, in partita e alla fine non contano i nomi dei giocatori, le iniziali delle
   pedine e i segni accanto al nome («Computer», «Scollegato», `segnoPersona()`): dicono chi siede, come il nome. Nel
   tavolo i giochi proposti entrano solo nelle parole che restano (`paroleTavolo()` di `salotto.js`).
6. Restano le regole di sempre: italiano semplice, mai «soldi», «scommessa», «vincita» (gettoni).

## 3. Token

Valori approvati nella pagina «Stile di gioco». Si mettono in `tokens.css` al posto dei valori vecchi dove il nome
esiste già, così i componenti che usano i ruoli cambiano da soli.

### 3.1 Colori

| Nome | Valore | Uso |
|---|---|---|
| panno | `#12594A` | fondo di **tutte** le pagine (menu compreso): `--verde-800` |
| panno alto | `#1E7462` | luce al centro del panno (gradiente radiale), `--verde-700` |
| panno basso | `#0C4136` | bordi del panno, `--verde-900` |
| incasso | `rgba(0,0,0,.22)` | pulsanti tondi, caselle, chip, schede dei giochi (sotto il nome) |
| avorio | `#FFF8EA` | testo sul panno, facce delle carte del modo |
| testo 2 | `#CFE3DA` | etichette sotto le icone, didascalie (6:1 sul panno; **non** sul panno alto) |
| oro | `#F2B33D`, spessore `#A8700E` | azione principale, selezione, «Tocca a te», capotavola |
| rosso | `#C8362B`, spessore `#86211A` | «Via!» (si comincia), «Entra» del codice |
| azzurro | `#3A7BE0` | modo «Telefoni» |
| legno | `#6B3F22`, filo `#4A2A15` | bordo del tavolo ovale |
| famiglie | blu `#2456B8` · ocra `#B07A12` · verde `#2F8A4E` · rosso `#C8362B` | fascia delle schede dei giochi |

Il **crema** (`--crema-*`) non è più il fondo del menu: resta solo per le facce delle carte e dei dialoghi chiari.
I ruoli della §3 di `tokens.css` («superficie tavolo») diventano quelli di `:root`: tutte le pagine sono «su tavolo».
Le tovaglie di stagione (feste, legno) cambiano solo le quattro variabili `--tavolo*` come oggi.

Sfondo del panno: `radial-gradient(120% 70% at 50% 28%, panno alto 0%, panno 48%, panno basso 100%)`, fisso sulla
pagina (non si ripete per sezione).

### 3.2 Caratteri

- **Titoli, pulsanti, nomi dei giochi, numeri: Lilita One** (OFL, un solo peso 400) da `@fontsource/lilita-one@5.3.0`.
  `font-synthesis: none` sui titoli: niente grassetto finto (i pesi 750/800 di oggi diventano 400).
- **Testi, etichette: Atkinson Hyperlegible Next** (come oggi), 700 per le etichette sotto le icone.
- Bricolage Grotesque resta **solo** dentro le carte francesi disegnate (indici): non più nei titoli.

| Ruolo | Telefono | Note |
|---|---|---|
| titolo dello schermo | 34 px (26 se c'è il pulsante indietro accanto) | Lilita, una riga |
| pulsante grande | 23 px | Lilita |
| nome del gioco nella scheda | 21 px | Lilita |
| numero nella pillola dei conti | 19 px | Lilita |
| etichetta sotto un'icona | 15 px, 700 | Atkinson |
| riga di stato | 16 px, 700 | Atkinson |

Sulla TV le stesse misure in `rem` (la radice cresce già con B7).

### 3.3 Spazi

Scala unica: **8 · 16 · 24 · 32 · 48**.

- margine del telefono: **20 px** ai lati (oggi 16 o meno), 18 sopra;
- tra gli elementi di uno schermo: **22-24 px** (oggi 8-12);
- tra elementi vicini dello stesso gruppo (schede dei giochi, pedine): **16 px**;
- prima di una nuova sezione: **32-48 px**;
- il pulsante principale si appoggia in basso (`margin-top: auto`) quando lo schermo ha spazio.

### 3.4 Misure dei controlli

| Controllo | Misura |
|---|---|
| pulsante grande (`.bt`) | alto **62 px**, raggio 20, spessore 6 px sotto |
| pulsante tondo con etichetta sotto (`.tondo`) | **56 px** (48 nella barra in alto), icona 24-26 |
| pedina (avatar) | **58 px**, anello avorio 3 px; posto libero tratteggiato con «+» |
| casella del codice | 40 × 48, raggio 9 |
| scheda del gioco | due colonne, gap 16, fascia figure 104 px, raggio 20 |
| pillola dei conti | alta 40, icona 20 + numero |
| carte del modo (Inizio) | 88 × 160, raggio 14 |

## 4. Componenti

Nomi CSS indicativi; chi li scrive può usare i nomi già nel codice se fanno la stessa cosa.

- **`.bt` pulsante con spessore**: fondo pieno, `box-shadow: 0 6px 0 <spessore>`; premuto `translateY(4px)` e ombra
  2 px (90 ms). Varianti: `.oro` (azione principale sul panno), `.rosso` (si comincia: «Via!», «Entra»), `.vetro`
  (secondaria: incasso + anello `inset 0 0 0 2px rgba(255,248,234,.3)`). Sempre icona + parole.
- **`.tondo` icona tonda con etichetta sotto**: per le azioni secondarie in fila (Invita · Regole · Computer). Al
  massimo tre in fila, gap 28.
- **Mano dei modi** (Inizio): tre carte avorio a ventaglio (−6°, 0, +6°), ognuna con un tondo colorato e l'icona
  (TV oro, Telefoni azzurro, Da solo rosso) e **una parola**. La scelta si alza di 18 px, si raddrizza, scala 1,07 e
  prende l'anello oro (260 ms `cubic-bezier(.2,.8,.2,1)`); il pulsante sotto dice «Gioca con la TV / sui telefoni /
  da solo». Riferimento del movimento: «Agent Cards With Expanding Marks» (MagpUI). È un `radiogroup`: frecce e
  `aria-checked`.
- **Pioggia di semi**: alla scelta di una carta del modo o di un gioco, 12 pallini nei colori dei semi partono dal
  centro e svaniscono (520 ms). Riferimento: «Game controller icons with pixel bursts» (MagpUI). Con
  `prefers-reduced-motion` non c'è. Mai su elementi con filtri.
- **Scheda del gioco (mazzo)**: fascia del colore della famiglia con **due carte vere** del gioco a ventaglio
  (−9°, +8°) che escono dal fondo; sotto, il nome (Lilita 21) e una riga di icone: persone + «2-4», orologio + «15'».
  Niente descrizione nella scheda: la descrizione sta nella pagina del gioco.
- **Tavolo ovale con pedine** (il tavolo, S10-S14): ovale di panno con bordo di legno; pedine ai posti, corona oro sul
  capotavola, posti liberi tratteggiati con «+» (toccare = invita). Al centro l'icona delle persone e «2 di 4».
  Codice e QR **stanno sulla TV**, non sul telefono, nel modo TV; nel modo telefoni il «+» apre il foglio «Invita».
- **Chip**: pillola con anello oro, icona o carta piccola + una parola («Scopa», «TV»). In alto a destra nel catalogo
  dice il modo scelto (toccarla = cambia modo).
- **Pillola dei conti** (partita): icona + numero (scope, prese, punti, gettoni), in alto a destra.
- **Nastro «Tocca a te»**: nastro oro con le code, sopra la mano. È l'unica scritta della partita oltre ai nomi.
- **Caselle del codice**: cinque caselle incassate + tasto rosso con la freccia; sopra solo «Hai un codice?».
- **Barra in alto**: a sinistra indietro o «⋯», al centro il titolo o il chip, a destra «?» o i conti. Tondi da 48.

## 5. Icone

Tratto 2,2, estremi tondi, `currentColor`, viewBox 24. Quelle nuove (disegnate per la pagina «Stile di gioco»):

```js
cards:  '<rect x="3" y="5" width="11" height="16" rx="2"/><path d="M10 3.5 18.5 3a2 2 0 0 1 2 1.9l.5 13.5a2 2 0 0 1-1.9 2l-1.6.1"/>',
help:   '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 3.8"/><path d="M12 17.3v.01"/>',
tel:    '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.3h2"/>',
bot:    '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13v1.5M15 13v1.5M2 13v3M22 13v3"/><circle cx="12" cy="3.5" r="1"/>',
play:   '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>',
enter:  '<path d="M5 12h13M13 6.5 18.5 12 13 17.5"/>',
people: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><path d="M16 5.6a3 3 0 0 1 0 5.8M18 14.7c1.6.6 2.7 2.1 3 4.8"/>',
clock:  '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
crown:  '<path d="M3.5 8.5 7.5 12 12 5l4.5 7 4-3.5-1.8 10H5.3z" fill="currentColor"/>',
plus:   '<path d="M12 5v14M5 12h14"/>',
share:  '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
broom:  '<path d="M19.5 3 12.8 11.2"/><path d="M10.2 9.4c2.3-.3 4.5 1.3 4.9 3.6L9.6 21c-2.8-.9-5.7-3.4-6.6-6.3z"/><path d="m6.5 17.8 2.7-3.3M5 15.7l2.6-2.9"/>',
```

Restano quelle di `icons.js` (tv, indietro, altro, regole, stella…), portate allo stesso tratto. Ogni pulsante e ogni
numero dei conti ha la sua icona; un'icona senza parola solo nella barra in alto (indietro, «⋯», «?»), con
`aria-label`.

## 6. Movimento

Si aggiunge al §7 di 08, non lo sostituisce: pressione 90 ms, scelta 260 ms, pioggia 520 ms. Niente animazioni
infinite. Tutto spento con `prefers-reduced-motion` (si vede subito lo stato finale).

## 7. CSS delle TV

Le cose usate nel prototipo che vanno bene su Chromium 94-108: `inset`, `aspect-ratio`, `gap` nei flex,
`clip-path`, `isolation`, `place-items`, `radial-gradient`. **Da non usare**: `zoom` (solo nella pagina di prova),
`light-dark()`, `:has`, `color-mix`, CSS annidato. `font-synthesis: none` funziona da Chromium 97: sotto, il titolo
può uscire in grassetto finto (accettato).

## 8. Lavoro e verifica

| Passo | Chi | Cosa |
|---|---|---|
| P1 fondamenta | PL-A, commit a sé | `@fontsource/lilita-one@5.3.0`, token della §3 in `tokens.css`, tutte le pagine sul panno, `.bt` `.tondo` `.chip` `.conta` `.nastro` in `componenti.css`, icone della §5 in `icons.js`. Il coordinatore la unisce subito nella base. |
| P2 hub | PL-A | Inizio (mano dei modi, caselle del codice), catalogo (schede-mazzo), pagina del gioco, tavolo (ovale e pedine), fogli; testi secondo la §2. |
| P3 partita e TV | PL-B, dopo aver unito P1 | barra in alto con conti a icone, nastro «Tocca a te», mano e tavolo, fine; la TV con la stessa pelle; `style.css` e testi dei giochi. |

Verifica di ogni passo (oltre a `npm test`, build, hub-giochi e hub-tavolo verdi):

- schermate a 390×844, 1366×768 e TV 1920×1080 (tutte e due le stagioni), guardate una per una;
- conteggio delle parole visibili per schermo (§2.5) prima e dopo, nel diario;
- nessun testo tagliato o sovrapposto, nessuno scorrimento orizzontale;
- contrasto del testo ≥ 4,5:1 (etichette sotto le icone comprese), bersagli ≥ 48 px;
- «DA VERIFICARE SU IPHONE» resta finché nessuno lo prova.
