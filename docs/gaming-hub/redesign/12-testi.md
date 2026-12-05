# 12 · Testi: revisione di tutte le scritte in italiano

Richiesta dell'utente del 05/12/2026: rivedere tutti i testi dell'interfaccia perché siano naturali, chiari e
coerenti, e rendere le regole dei giochi facili da consultare. Ramo locale `redesign/testi`.

Il metodo completo sta nella skill di progetto `.claude/skills/scrittura-tavolata/SKILL.md`: va letta prima di
scrivere o correggere un testo visibile. Qui c'è il riassunto, le fonti e il registro delle modifiche.

## 1. Il metodo in breve

1. **Prima il senso, poi la forma.** Si legge il testo nel suo schermo (pulsante, momento, foglio, regola) e si
   controlla che cosa deve far fare. Nelle regole la sostanza non cambia: si confronta con `games/guide.js`
   precedente, con il motore del gioco (`games/<id>/rules.js`) e con le fonti citate.
2. **Si tolgono i segni della scrittura automatica**: aperture del tipo «Ecco…», «non solo… ma anche», chiuse a effetto,
   triadi messe lì per ritmo, trattino lungo, esclamativi, parole gonfie («fondamentale», «esperienza»), verbi lunghi
   al posto di «è» e «ha», nominalizzazioni, passivi, calchi dall'inglese. Esempi prima/dopo nella skill.
3. **Voce di Tavolata**: si dà del tu, frasi corte con soggetto e verbo, parole di casa («dai le carte», «tocca a te»),
   nessun tono da ufficio, nessuna promessa. Numeri in cifre quando contano (2 mazzi, 40 punti).
4. **Tetti di parole** (09-pelle-sul-tavolo.md §2): pulsante = icona + una o due parole; una riga di stato di al più
   cinque parole; titoli di al più tre parole; niente paragrafi sugli schermi di gioco.
5. **Glossario**: una parola per ogni cosa (tabella nella skill e §3 qui sotto).
6. **Controllo finale**: lista di spunta nella skill, poi `npm test`, le due prove nel browser e la ricerca delle parole
   vietate.

### Come si scrivono adesso le regole

Ogni gioco ha la stessa struttura (`games/guide.js`, disegnata da `apps/hub/src/regole.js`):

- **In breve**: la frase del catalogo, il riquadro **Da ricordare** (la regola che si sbaglia più spesso, al più 22
  parole) e **3 passi** numerati.
- **Sezioni** con titoli corti e descrittivi (Preparazione, Il turno, Chi prende, Punti e fine…), punti brevi, passi
  numerati per le sequenze e, dove serve, un **esempio con le carte vere** disegnate da `cardHTML`.
- **Le carte**, **Varianti** (scelte prima del via, con «(di solito)» accanto a quella di base), **Parole**, **Fonti**.
- Un indice a pillole in alto (sul telefono resta fermo in cima; sulla TV e sullo schermo largo sta in una colonna a
  sinistra) porta a ogni sezione.
- `**parola**` in guide.js diventa grassetto: si usa solo per il punto che decide la regola (es. «almeno **40 punti**»).

Le prove (`test/hub/catalogo.test.mjs`) controllano la struttura: regola da ricordare ≤ 22 parole, titoli ≤ 3 parole,
punti ≤ 30 parole (tranne la tabella della primiera), una pillola dell'indice per ogni sezione.

## 2. Fonti lette (05/12/2026)

- Skill «humanizer» (v4.0.0): https://github.com/blader/humanizer (SKILL.md: i 24 segni della scrittura AI).
- Wikipedia, «Signs of AI writing»: https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing
- Designers Italia, microtesti: https://designers.italia.it/design-system/fondamenti/microtesti/
- Designers Italia, linguaggio: https://designers.italia.it/design-system/fondamenti/linguaggio/
- Designers Italia, tono di voce: https://designers.italia.it/design-system/fondamenti/tono-di-voce/
- Microsoft, guida di stile italiana:
  https://download.microsoft.com/download/f/f/7/ff70427c-1f7e-429f-96be-724d2e49cd47/ita-ita-StyleGuide.pdf
- Fastweb Plus, come riconoscere un testo generato dall'IA:
  https://www.fastweb.it/fastweb-plus/intelligenza-artificiale/come-riconoscere-testo-generato-da-ia/

Dalle fonti inglesi sono presi i segni; gli esempi e le correzioni sono stati riscritti per l'italiano (ad esempio
«andare a + infinito», «effettuare», «risulta», le maiuscole nei titoli all'inglese, il «tu» costante).

## 3. Glossario (sintesi)

| Si dice | Non si dice |
|---|---|
| tavolo, capotavola, posto, codice | stanza, host, slot, PIN |
| partita · smazzata · mano (secondo il gioco) | match, round |
| presa, «in tavola» | trick, campo |
| mazzo (giochi italiani) · tallone e pozzo (Scala 40) · tallone e scarti (Burraco) · pozzetto | deck, monte (nei testi nuovi) |
| mazziere · banco (Sette e mezzo, Tombola) | dealer, croupier |
| gettoni, senza valore | soldi, scommessa, vincita, crediti, fiches |
| computer | bot, CPU, IA |
| Coppia gialla · Coppia azzurra | Coppia blu, squadra, team |
| regole classiche · «(di solito)» | default, standard |
| Collega la TV | Trasmetti, In onda |

Tipografia: virgolette «», apostrofo ’, puntini … in un solo carattere, niente trattino lungo, · come separatore.

## 4. Registro delle modifiche

| File | Che cosa cambia |
|---|---|
| `.claude/skills/scrittura-tavolata/SKILL.md` | nuova skill: metodo, segni AI in italiano con esempi, voce, glossario, tetti di parole, regole, lista finale, fonti |
| `games/guide.js` | regole degli 11 giochi riscritte con la struttura del §1; tolti `inBreve` e `punti` (doppioni dei passi), nuovi `chiave` e `sezioni` con esempi; stesse regole, stesse fonti |
| `apps/hub/src/regole.js` | disegna «Da ricordare», sezioni, elenchi, esempi con le carte; indice a pillole per ogni sezione; testi di Varianti e Fonti più corti |
| `apps/hub/src/menu.css` | stile delle regole: indice fermo in cima, riquadro «Da ricordare», esempio tratteggiato, due colonne da 900 px (CSS adatto a Chromium 94) |
| `games/catalog.js` | frasi dei giochi, delle famiglie, delle difficoltà e delle categorie |
| `apps/hub/src/menu.js` | «Il codice del tavolo», pagina del mazzo, «Come funziona», domande frequenti |
| `apps/hub/src/main.js` | conferme a domanda con pulsanti di una parola; errori più corti |
| `apps/hub/src/salotto.js` | «Ti siedi alla prossima partita» |
| `apps/hub/src/frasi.js` | «Ora non puoi giocarla» |
| `apps/hub/src/cast.js` | «Collega la TV»; tolta la riga sull'app per iPhone (G6: è solo un'idea) |
| `games/{briscola,scopa,scopone,tressette}/ui.js` | «Coppia azzurra» al posto di «Coppia blu» |
| `games/tressette/rules.js` | opzione «Le accuse»: etichetta corta, l'elenco passa nella spiegazione |
| prove | `catalogo.test.mjs` (struttura delle regole), `frasi.test.mjs`, `scopone.test.mjs`, `tools/e2e/hub-tavolo.mjs` (testi attesi) |

Rivisti e lasciati come erano, perché già corti e chiari: `menu-tavolo.js`, `partita.js`, `tv.js`, `tv-salotto.js`,
`index.html`, i messaggi di errore del tavolo (`services/table/src/table.js`), le scritte di gioco di Cucù, Scala 40,
Burraco, Rubamazzo, Tombola, Sette e mezzo e Mercante in rete.

### Esempi prima/dopo

| Prima | Dopo |
|---|---|
| Lasci la partita? … «Esci lo stesso» | Esci dalla partita? … «Esci» |
| Lasci il tavolo ABCDE? Potrai rientrare con il codice. Il ruolo di capotavola passa a Bruno. | Lasci il tavolo? Potrai rientrare con il codice ABCDE. Il capotavola diventa Bruno. |
| Aspetti di sederti: entri alla prossima partita | Ti siedi alla prossima partita |
| Ora non si può giocare | Ora non puoi giocarla |
| Si gioca a prese · Ognuno cala una carta: la più forte prende la mano. | Giochi a prese · Ognuno gioca una carta: la più forte fa la presa. |
| Prendi le carte dal tavolo: settebello, primiera, denari e scope. | Prendi le carte in tavola con la carta uguale o con la somma. Si arriva a 11. |
| Senza briscola: rispondi al seme, conta i terzi e accusa il buon gioco. | Niente briscola: si risponde al seme e i punti si contano a terzi. Si arriva a 31. |
| C’è denaro in gioco? | Si gioca con il denaro? |
| Burraco pulito (senza matte) 200; semipulito (…) 150; sporco 100. Chiusura 100. | tre punti separati in «Punti e fine», uno per tipo di burraco, poi «La chiusura vale 100.» |
| Rubamazzo: un paragrafo unico con presa, furto e obbligo | «Da ricordare: si prende solo la carta di pari valore, mai per somma. Se puoi prendere, devi prendere.» + sezioni «Come si prende» e «Rubare» con esempio |

## 5. Dubbi e cose da controllare

- **Aggiunte alle regole prese dal motore**, non dal vecchio testo: Rubamazzo («Anche rubare un mazzetto conta come
  presa», «Rubare non è obbligatorio»), Scala 40 (il jolly preso dalla tavola va usato subito; la carta che si attacca
  non si scarta, tranne in chiusura e, in due, dopo aver aperto), Scopa e Scopone (valori della primiera). Sono scritte
  come fanno già i motori e come dicono le fonti nei commenti di `rules.js`, ma conviene rileggerle.
- Burraco: «In 4 c’è un pozzetto per coppia» riprende «uno per coppia» del testo di prima.
- Tressette: «chi gioca per primo in una presa» al posto di «chi ha cominciato»: stesso senso, da rileggere.
- Mercante in rete: i nomi delle figure restano con l'iniziale maiuscola, come nel codice del gioco.
- `cast.js`: tolta la riga «In arrivo l'app Tavolata…». Se l'utente vuole annunciare l'app, va rimessa con il suo
  consenso (G6 la tratta come idea).
- Non verificato su TV vere né su iPhone: le regole sono state viste solo nel Chromium delle prove.
