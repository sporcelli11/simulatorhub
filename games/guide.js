// Regole dei giochi per le persone. Mostrate nella scheda (#/gioco/<id>: solo i passi), nella pagina delle regole
// (#/gioco/<id>/regole) e nel foglio delle regole al tavolo, disegnate da apps/hub/src/regole.js. La frase breve del
// gioco è `tagline` in games/catalog.js.
//
// Forma (skill .claude/skills/scrittura-desco, docs/gaming-hub/redesign/12-testi.md): uguale per tutti i giochi,
// così una regola si trova sempre nello stesso posto.
//   chiave   la regola da ricordare: una sola, quella che sbaglia chi conosce un gioco simile (riquadro in testa)
//   esempio  l'esempio accanto alla regola da ricordare: { riga, carte: [{ chi, carte | segni, segno? }], presi? }.
//            riga: una riga sola; carte: codici del motore, disegnati con il mazzo scelto; segni: caselle con un
//            numero o una parola dove il gioco non ha carte ({ t, on } è la casella accesa); segno: l'etichetta di
//            un gruppo («Prende»); presi: le carte da cerchiare. Facoltativo: dove un esempio non si può disegnare
//            senza inventare, non c'è (Quiz, Mimi, Mercante in fiera)
//   breve    i passi in vista, al massimo 5, una riga l'uno: { ico, testo }. ico è una chiave di icons.js, usata con
//            il suo significato (SIGNIFICATI) e mai due volte nello stesso gioco
//   punti    la tabellina: [{ nome?, voci: [{ carte | ico | segno | tacche, nome, valore }] | segni }]. Facoltativa
//            (Rubamazzo e Asino non hanno punti); puntiTitolo cambia il titolo («Le carte», «I premi»), puntiNota
//            aggiunge una riga sotto
//   passi    il gioco in 3 passi, per esteso (dentro «Passo per passo», nel foglio)
//   sezioni  [{ titolo, passi?, punti?, esempio? }]: titolo di una-tre parole che dice l'argomento; passi: una
//            sequenza (elenco numerato); punti: una regola per punto (elenco); esempio: { testo, carte?: [{ chi,
//            carte }] }, con le carte vere (codici del motore) disegnate in un riquadro
//   carte    la forza o il valore delle carte (con la fila di carte vere dove aiuta, FILA in regole.js); facoltativo
//   parole   le parole del gioco; fonti
// Nei testi «**parola**» diventa grassetto: si usa poco.
//
// Da dove viene la sostanza (niente regole inventate, niente semplificazioni che cambiano il senso):
// - passi e regole: docs/gaming-hub/redesign/04-architettura-navigazione.md §4.3 e 02-benchmark-regole.md §3.x
//   («Regole in un minuto»), controllati su games/<id>/rules.js, con le correzioni della direzione creativa (00 §5.5,
//   §7): Burraco con il semipulito di base (FIBur art. 13 e 18), Scopone «10 a testa, tavola vuota (scopone
//   scientifico)», gettoni senza valore dove la tradizione usa una posta;
// - la riscrittura del 05/12/2026 (12-testi.md) ha cambiato la forma, non i fatti: ogni regola della versione di
//   prima c'è ancora; le poche aggiunte (presa obbligatoria anche rubando nel Rubamazzo, jolly da usare subito e
//   scarto che si attacca nella Scala 40, valori della primiera) vengono dai motori e dalle loro fonti;
// - le frasi su chi vince, quando si fa una cosa e che cosa è obbligatorio si controllano sui motori in
//   test/games/guide.test.mjs (12-testi.md §7: Rubamazzo, Briscola in 3, accuse del Tressette in 2, pozzo della Scala 40);
// - fonti: 02-benchmark-regole.md §1.1 (lette il 04/12/2026) e le ricerche in docs/gaming-hub/ricerca/.
// Le varianti in uso al tavolo NON stanno qui: si leggono da rules.options (label, names, help) e dallo stato del tavolo.
// Nei testi mai parole di denaro: solo «gettoni» senza valore (CLAUDE.md, 00-direzione-creativa.md §4.5).

// Fonti mostrate: Wikipedia, pagat, federazioni e istituzioni. I siti commerciali (app di gioco, portali) restano
// nelle ricerche (02-benchmark-regole.md §1.1) e nei commenti dei motori (backlog 33; prova in test/hub/fonti.test.mjs).
const PG = (pagina, titolo) => ({ nome: `pagat.com · ${titolo}`, url: `https://www.pagat.com/${pagina}` });
const WP = (voce, titolo = voce.replace(/_/g, ' ')) => ({ nome: `Wikipedia · ${titolo}`, url: `https://it.wikipedia.org/wiki/${voce}` });

// valori della primiera (games/scopa/rules.js, PRIMIERA): uguali in Scopa e Scopone
const PRIMIERA = 'Primiera: conta la carta migliore di ogni seme. Sette 21, sei 18, asso 16, cinque 15, quattro 14, tre 13, due 12, figure 10. Serve almeno una carta per seme.';

// i punti di fine smazzata della Scopa e dello Scopone, 1 ciascuno (games/scopa/rules.js)
const PUNTI_SCOPA = [{ nome: '1 punto ciascuno', voci: [
  { ico: 'carte', nome: 'Più carte', valore: '1' }, { carte: ['D2', 'D5', 'D9'], nome: 'Più denari', valore: '1' },
  { carte: ['D7'], nome: 'Settebello', valore: '1' }, { carte: ['D7', 'C7', 'S7', 'B7'], nome: 'Primiera', valore: '1' },
  { ico: 'scopa', nome: 'Ogni scopa', valore: '1' },
] }];

export const GUIDE = Object.freeze({
  briscola: {
    chiave: 'Non devi rispondere al seme: puoi giocare la carta che vuoi.',
    esempio: { riga: 'Briscola bastoni: il due batte l’asso di coppe.',
      carte: [{ chi: 'Briscola', carte: ['B5'] }, { chi: 'Anna', carte: ['C1'] }, { chi: 'Bruno', carte: ['B2'], segno: 'Prende' }] },
    breve: [
      { ico: 'mazziere', testo: 'Hai 3 carte. Sotto il mazzo c’è la briscola.' },
      { ico: 'carte', testo: 'A turno giochi una carta: quella che vuoi.' },
      { ico: 'prese', testo: 'Prende la briscola più alta; senza briscole, la più alta del primo seme.' },
      { ico: 'mazzo', testo: 'Chi prende pesca e gioca per primo.' },
      { ico: 'traguardo', testo: 'Finite le carte, vince chi ha più punti.' },
    ],
    punti: [{ voci: [
      { carte: ['S1'], nome: 'Asso', valore: '11' }, { carte: ['S3'], nome: 'Tre', valore: '10' }, { carte: ['S10'], nome: 'Re', valore: '4' },
      { carte: ['S9'], nome: 'Cavallo', valore: '3' }, { carte: ['S8'], nome: 'Fante', valore: '2' }, { carte: ['S7', 'S4', 'S2'], nome: 'Le altre', valore: '0' },
    ] }],
    puntiNota: 'In tutto 120 punti.',
    passi: [
      'Hai 3 carte. La carta scoperta sotto il mazzo dice il seme di briscola.',
      'A turno ognuno gioca una carta. Prende la briscola più alta; se non ce ne sono, la carta più alta del primo seme giocato.',
      'Chi prende pesca per primo e gioca per primo. Finite le carte, chi ha più punti vince la smazzata.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Mazzo da 40 carte.',
        'In 2 o in 3 ognuno gioca per sé; in 3 si toglie un due. In 4 si gioca a coppie, con il compagno di fronte.',
        'Ognuno riceve 3 carte. La carta scoperta sotto il mazzo dice il seme di briscola: è l’ultima che si pesca.',
      ] },
      { titolo: 'Chi prende', punti: [
        'Non c’è obbligo di rispondere al seme.',
        'Prende la **briscola** più alta.',
        'Se nessuno ha giocato briscola, prende la carta più alta del seme giocato per primo.',
        'Chi prende pesca per primo e gioca per primo nella presa dopo.',
      ], esempio: {
        testo: 'La briscola è bastoni. Anna gioca l’asso di coppe, Bruno il due di bastoni: prende Bruno, perché ha giocato briscola.',
        carte: [{ chi: 'Anna', carte: ['C1'] }, { chi: 'Bruno', carte: ['B2'] }],
      } },
      { titolo: 'In quattro', punti: [
        'Si gioca a coppie, con il compagno di fronte.',
        'Finito il mazzo, i compagni vedono le carte l’uno dell’altro.',
      ] },
      { titolo: 'Punti e fine', punti: [
        'Asso 11, tre 10, re 4, cavallo 3, fante 2; le altre carte 0. In tutto 120 punti.',
        'Vince la smazzata chi ha più punti.',
        'In 2 e in 4 vince chi fa più di 60 punti; in 4 si contano quelli della coppia. Con 60 a 60 la smazzata non va a nessuno.',
        'In 3 ognuno conta i suoi: vince chi ne ha di più, anche meno di 61. Se i primi sono pari, si gioca un’altra smazzata tra tutti e tre.',
        'Di solito si gioca al meglio di 3: vince la partita chi vince 2 smazzate.',
      ] },
    ],
    carte: 'Dalla più forte: asso, tre, re, cavallo, fante, 7, 6, 5, 4, 2.',
    parole: [
      ['Briscola', 'il seme che batte tutti gli altri.'],
      ['Carico', 'asso o tre, le carte che valgono di più.'],
      ['Liscio', 'una carta che vale 0 punti.'],
    ],
    fonti: [PG('aceten/briscola.html', 'Briscola'), WP('Briscola')],
  },

  scopa: {
    chiave: 'Se puoi prendere, devi prendere. Se in tavola c’è la carta uguale alla tua, prendi quella.',
    esempio: { riga: 'Prendi il re, non il 6 e il 4.', presi: ['C10'],
      carte: [{ chi: 'Giochi', carte: ['B10'] }, { chi: 'In tavola', carte: ['C10', 'C6', 'S4'] }] },
    breve: [
      { ico: 'mazziere', testo: '3 carte a testa, 4 scoperte in tavola.' },
      { ico: 'carte', testo: 'A turno giochi una carta.' },
      { ico: 'prese', testo: 'Prendi la carta uguale, o più carte che fanno la somma.' },
      { ico: 'scopa', testo: 'Se svuoti la tavola fai scopa: 1 punto.' },
      { ico: 'traguardo', testo: 'Finito il mazzo si contano i punti. Vince chi arriva a 11.' },
    ],
    punti: PUNTI_SCOPA,
    passi: [
      'Hai 3 carte; 4 sono scoperte in tavola. Quando finite le carte in mano, se ne danno altre 3.',
      'Giochi una carta e prendi quella di pari valore, oppure più carte che sommate fanno il suo valore. Se svuoti la tavola fai scopa.',
      'Finito il mazzo si contano carte, denari, settebello, primiera e scope. Vince chi arriva a 11.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Mazzo da 40 carte. In 2 o in 3 ognuno gioca per sé; in 4 si gioca a coppie.',
        'Ognuno riceve 3 carte e 4 vanno scoperte in tavola.',
        'Quando tutti hanno finito le carte in mano, se ne danno altre 3 a testa.',
        'Se all’inizio in tavola ci sono 3 o 4 re, si ridanno le carte.',
      ] },
      { titolo: 'Come si prende', punti: [
        'Prendi la carta di pari valore, oppure più carte che sommate fanno il valore della tua.',
        'Se puoi prendere, devi prendere.',
        'Se in tavola c’è la carta uguale, prendi quella e non la somma.',
        'Se ci sono somme diverse, scegli tu quale prendere.',
      ], esempio: {
        testo: 'Giochi un re, che vale 10. In tavola ci sono un 6 e un 4: li prendi tutti e due, perché 6 + 4 fa 10. Se ci fosse anche un re, dovresti prendere il re.',
        carte: [{ chi: 'Giochi', carte: ['B10'] }, { chi: 'In tavola', carte: ['C6', 'S4'] }],
      } },
      { titolo: 'Scopa', punti: [
        'Se prendi tutte le carte in tavola fai **scopa**: vale 1 punto.',
        'Con l’ultima carta della smazzata non si fa scopa.',
        'Alla fine, le carte rimaste in tavola vanno a chi ha preso per ultimo.',
      ] },
      { titolo: 'Punti e fine', punti: [
        'A fine smazzata vale 1 punto ciascuno: più carte, più denari, il settebello, la primiera. In parità quel punto non va a nessuno.',
        'Più 1 punto per ogni scopa.',
        PRIMIERA,
        'Vince chi arriva a 11 con più punti degli altri. Se si è pari, si gioca un’altra smazzata.',
      ] },
    ],
    carte: 'Per prendere: dall’asso (1) al 7 vale il numero, fante 8, cavallo 9, re 10.',
    parole: [
      ['Settebello', 'il sette di denari: vale 1 punto da solo.'],
      ['Primiera', 'il punto di chi ha le carte migliori, una per seme; contano soprattutto i sette.'],
      ['Scopa', 'prendere tutte le carte in tavola.'],
      ['Re bello, napola', 'punti in più che si possono scegliere prima del via.'],
    ],
    fonti: [PG('fishing/scopa.html', 'Scopa'), WP('Scopa_(gioco)', 'Scopa')],
  },

  burraco: {
    chiave: 'Per chiudere servono il pozzetto e almeno un burraco, cioè un gioco di almeno 7 carte.',
    esempio: { riga: '7 carte in fila senza matte: burraco pulito, 200 punti.',
      carte: [{ chi: 'Burraco', carte: ['H4', 'H5', 'H6', 'H7', 'H8', 'H9', 'H10'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Hai 11 carte. Da parte, 2 pozzetti da 11.' },
      { ico: 'mazzo', testo: 'Peschi dal tallone, o prendi tutti gli scarti.' },
      { ico: 'cala', testo: 'Se vuoi, cali giochi o attacchi carte.' },
      { ico: 'scarta', testo: 'Scarti una carta.' },
      { ico: 'pozzetto', testo: 'Finite le carte, prendi il pozzetto e continui.' },
    ],
    punti: [{ nome: 'Premi', voci: [
      { nome: 'Burraco pulito', valore: '200' }, { nome: 'Semipulito', valore: '150' }, { nome: 'Sporco', valore: '100' },
      { nome: 'Chiusura', valore: '100' }, { nome: 'Senza pozzetto', valore: '−100' },
    ] }, { nome: 'Carte', voci: [
      { carte: ['J1'], nome: 'Jolly', valore: '30' }, { carte: ['P2'], nome: 'Due', valore: '20' }, { carte: ['P1'], nome: 'Asso', valore: '15' },
      { carte: ['P13', 'P10', 'P8'], nome: 'Dal re all’otto', valore: '10' }, { carte: ['P7', 'P5', 'P3'], nome: 'Dal sette al tre', valore: '5' },
    ] }],
    puntiNota: 'Vince chi arriva a 1005.',
    passi: [
      'Si gioca con 2 mazzi francesi e 4 jolly. Hai 11 carte; da parte ci sono 2 pozzetti da 11.',
      'Al tuo turno peschi dal tallone o prendi tutti gli scarti, cali o attacchi, poi scarti una carta.',
      'Chi finisce le carte prende il pozzetto e continua. Per chiudere servono il pozzetto e almeno un burraco. Si gioca fino a 1005.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'In 2, oppure in 4 a coppie.',
        '108 carte: 2 mazzi francesi e 4 jolly.',
        'Ognuno riceve 11 carte. Da parte ci sono 2 pozzetti da 11 carte.',
      ] },
      { titolo: 'Il turno', passi: [
        'Pesca una carta dal tallone, oppure prendi tutti gli scarti.',
        'Se vuoi, cala nuovi giochi o attacca carte ai giochi tuoi o della tua coppia.',
        'Scarta una carta.',
      ] },
      { titolo: 'I giochi', punti: [
        'Scala: almeno 3 carte dello stesso seme, in fila.',
        'Tris: 3 o più carte dello stesso valore.',
        'Jolly e due fanno da **matta**: al massimo una per gioco.',
      ], esempio: {
        testo: 'Scala di cuori con il jolly al posto del 7. Va bene: c’è una sola matta.',
        carte: [{ chi: 'Scala', carte: ['H5', 'H6', 'J1', 'H8'] }],
      } },
      { titolo: 'Pozzetto e chiusura', punti: [
        'Chi finisce le carte in mano prende il pozzetto e continua. In 4 c’è un pozzetto per coppia.',
        'Un gioco di 7 carte o più è un burraco.',
        'Per chiudere servono il pozzetto e almeno un burraco.',
        'Si chiude scartando l’ultima carta, che non può essere una matta.',
      ] },
      { titolo: 'Punti e fine', punti: [
        'Burraco pulito (senza matte): 200 punti.',
        'Burraco semipulito (con la matta, ma con almeno 7 carte di fila senza matta): 150.',
        'Burraco sporco (con la matta): 100.',
        'La chiusura vale 100.',
        'Si contano le carte calate e i premi, meno le carte rimaste in mano.',
        'Chi non ha preso il pozzetto perde 100 punti.',
        'Vince chi arriva a 1005.',
      ] },
    ],
    carte: 'Valori: jolly 30, due 20, asso 15, dal re all’otto 10, dal sette al tre 5.',
    parole: [
      ['Pozzetto', 'le 11 carte da parte che prende chi finisce le carte in mano.'],
      ['Matta', 'jolly o due, che prende il posto di un’altra carta.'],
      ['Burraco', 'un gioco di almeno 7 carte.'],
      ['Tallone', 'le carte coperte da cui si pesca.'],
    ],
    fonti: [{ nome: 'Codice di gara F.I.Bur. 2019 (art. 13 e 18)', url: 'https://www.burraconetwork.com/file/fibur/upload_documenti/MVA4bGMxdFhcPjpcYHVHOzcoRV4I.pdf' },
      PG('rummy/burraco.html', 'Burraco'), WP('Burraco')],
  },

  'scala-40': {
    chiave: 'La prima volta che cali devi aprire: giochi che valgono almeno 40 punti.',
    esempio: { riga: '30 + 18 fa 48: puoi aprire.',
      carte: [{ chi: 'Tris', carte: ['P13', 'H13', 'F13'] }, { chi: 'Scala', carte: ['Q5', 'Q6', 'Q7'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Hai 13 carte.' },
      { ico: 'mazzo', testo: 'Peschi una carta dal tallone.' },
      { ico: 'cala', testo: 'Cali giochi o attacchi carte. La prima volta devi aprire.' },
      { ico: 'scarta', testo: 'Scarti una carta.' },
      { ico: 'traguardo', testo: 'Chi scarta l’ultima carta chiude.' },
    ],
    punti: [{ nome: 'Carte rimaste in mano', voci: [
      { carte: ['J1'], nome: 'Jolly', valore: '25' }, { carte: ['P1'], nome: 'Asso', valore: '11' },
      { carte: ['P13', 'P12', 'P11'], nome: 'Figure', valore: '10' }, { carte: ['P9', 'P6', 'P3'], nome: 'Le altre', valore: 'il numero' },
    ] }, { nome: 'Per aprire', voci: [
      { carte: ['H13', 'H12', 'H11'], nome: 'Figure', valore: '10' }, { carte: ['H1'], nome: 'Asso', valore: '1 o 11' },
      { carte: ['H9', 'H6', 'H3'], nome: 'Le altre', valore: 'il numero' }, { carte: ['J1'], nome: 'Jolly', valore: 'la carta che sostituisce' },
    ] }],
    puntiNota: 'Chi arriva a 101 di solito è fuori. Vince l’ultimo rimasto.',
    passi: [
      'Si gioca con 2 mazzi francesi e 4 jolly. Hai 13 carte.',
      'Al tuo turno peschi dal tallone, cali o attacchi, poi scarti. La prima volta devi aprire con almeno 40 punti; dopo puoi attaccare ai giochi di tutti.',
      'Chi scarta l’ultima carta chiude; gli altri contano le carte che hanno in mano. A 101 punti sei fuori: vince l’ultimo rimasto.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Da 2 a 6 giocatori, ognuno per sé.',
        '108 carte: 2 mazzi francesi e 4 jolly. Ognuno riceve 13 carte.',
      ] },
      { titolo: 'Il turno', passi: [
        'Pesca dal tallone. Se hai già aperto, puoi prendere invece la carta in cima al pozzo, ma devi usarla subito.',
        'Cala giochi o attacca carte.',
        'Scarta una carta.',
      ] },
      { titolo: 'I giochi', punti: [
        'Scala: almeno 3 carte dello stesso seme, in fila.',
        'Tris o poker: 3 o 4 carte dello stesso valore e di semi diversi.',
        'Al massimo un jolly per gioco.',
      ] },
      { titolo: 'Aprire', punti: [
        'La prima volta devi calare giochi che valgono almeno **40 punti**.',
        'Dopo puoi attaccare carte ai giochi di tutti.',
        'Dopo puoi anche prendere un jolly in tavola mettendo al suo posto la carta vera: il jolly va usato subito.',
        'Di solito servono 40 punti anche se cali tutto in un turno e chiudi senza aver aperto prima (chiusura in mano).',
      ], esempio: {
        testo: 'Tre re (30) e una scala 5, 6, 7 (18) fanno 48: puoi aprire.',
        carte: [{ chi: 'Tris', carte: ['P13', 'H13', 'F13'] }, { chi: 'Scala', carte: ['Q5', 'Q6', 'Q7'] }],
      } },
      { titolo: 'Scarto e chiusura', punti: [
        'Non puoi scartare una carta che si attacca a un gioco in tavola, tranne quando chiudi. In 2, dopo aver aperto, puoi.',
        'Chi scarta l’ultima carta chiude, ma non al primo giro.',
      ] },
      { titolo: 'Punti e fine', punti: [
        'A fine mano gli altri contano le carte che hanno in mano: jolly 25, asso 11, figure 10, le altre il loro numero.',
        'Chi arriva a 101 di solito è fuori. Vince l’ultimo rimasto.',
        'Finito il tallone, il pozzo si rimescola. Se succede due volte di fila e nessuno cala o attacca, alla terza la mano finisce: ognuno conta le carte in mano.',
      ] },
    ],
    carte: 'Valori per aprire: figure 10, asso 1 o 11, le altre il loro numero. Il jolly vale la carta che sostituisce.',
    parole: [
      ['Aprire', 'calare per la prima volta giochi da almeno 40 punti.'],
      ['Attaccare', 'aggiungere carte a un gioco già calato.'],
      ['Pozzo', 'la pila degli scarti. Si prende solo la carta in cima, dopo aver aperto.'],
      ['Tallone', 'le carte coperte da cui si pesca.'],
    ],
    fonti: [{ nome: 'F.I.S.C.A. · regolamento della Scala 40', url: 'https://www.fisca.it/regolamento_scala.html' }, PG('rummy/scala40.html', 'Scala 40'), WP('Scala_40')],
  },

  tressette: {
    chiave: 'Devi rispondere al seme. Se non ce l’hai, giochi quello che vuoi, ma non prendi.',
    esempio: { riga: 'Non hai spade: il tre di coppe non prende.',
      carte: [{ chi: 'Anna', carte: ['S5'] }, { chi: 'Tu', carte: ['C3'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Hai 10 carte. Non c’è briscola.' },
      { ico: 'carte', testo: 'Rispondi al seme, se ce l’hai.' },
      { ico: 'prese', testo: 'Prende la carta più alta del primo seme.' },
      { ico: 'mazzo', testo: 'In 2, dopo ogni presa si pesca dal monte.' },
      { ico: 'traguardo', testo: 'Vince chi arriva a 31.' },
    ],
    punti: [{ voci: [
      { carte: ['S1'], nome: 'Asso', valore: '1' }, { carte: ['S3', 'S2', 'S10'], nome: 'Tre, due e figure', valore: '1/3' },
      { ico: 'prese', nome: 'Ultima presa', valore: '1' },
    ] }, { nome: 'Le accuse', voci: [
      { carte: ['D1', 'D2', 'D3'], nome: 'Napoletana', valore: '3' }, { carte: ['D3', 'C3', 'S3'], nome: 'Tre assi, tre due o tre tre', valore: '3' },
      { carte: ['D1', 'C1', 'S1', 'B1'], nome: 'Tutti e quattro', valore: '4' },
    ] }],
    passi: [
      'Hai 10 carte. Non c’è briscola: prende la carta più alta del seme giocato per primo.',
      'Devi rispondere al seme; se non ce l’hai giochi quello che vuoi, ma non prendi. In 2 si pesca dal monte dopo ogni presa.',
      'Contano assi, tre, due, figure e l’ultima presa, più le accuse. Vince chi arriva a 31.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Mazzo da 40 carte.',
        'In 4 si gioca a coppie fisse, con 10 carte a testa.',
        'In 2 si hanno 10 carte a testa e un monte: dopo ogni presa si pesca.',
        'Comincia chi è dopo il mazziere.',
      ] },
      { titolo: 'Chi prende', punti: [
        'Non c’è briscola.',
        'Prende la carta più alta del seme giocato per primo.',
        'Devi rispondere al seme, se ce l’hai.',
        'Se non ce l’hai, giochi la carta che vuoi, ma non prendi.',
      ], esempio: {
        testo: 'Anna gioca il 5 di spade. Tu non hai spade e giochi il tre di coppe: non prendi, anche se il tre è la carta più forte.',
        carte: [{ chi: 'Anna', carte: ['S5'] }, { chi: 'Tu', carte: ['C3'] }],
      } },
      { titolo: 'Le accuse', punti: [
        'Danno punti in più. Si fanno al proprio turno, prima di giocare la carta.',
        'In 4 si fanno solo alla prima presa.',
        'In 2 si fanno alla prima presa. Poi, dopo ogni pesca, valgono solo le accuse con la carta appena pescata.',
        'Tre assi, tre due o tre tre: 3 punti. Tutti e quattro: 4 punti.',
        'Napoletana (asso, due e tre dello stesso seme): 3 punti.',
        'Di solito le segna il tavolo da solo.',
      ] },
      { titolo: 'In quattro', punti: [
        'Si gioca a coppie fisse.',
        'Chi gioca per primo in una presa può fare un segnale al compagno: busso, striscio o volo.',
      ] },
      { titolo: 'Punti e fine', punti: [
        'L’asso vale 1 punto. Tre, due, re, cavallo e fante valgono 1/3 di punto ciascuno.',
        'L’ultima presa vale 1 punto.',
        'In una smazzata ci sono 11 punti: i terzi che avanzano non si contano. Con 5 punti e 2/3, ne conti 5.',
        'Vince chi arriva a 31.',
        'Di solito si gioca fino in fondo: non ci si chiama fuori prima.',
      ] },
    ],
    carte: 'Dalla più forte: tre, due, asso, re, cavallo, fante, 7, 6, 5, 4.',
    parole: [
      ['Busso', 'chiedo al compagno di prendere con la sua carta migliore.'],
      ['Striscio', 'ho altre carte di questo seme.'],
      ['Volo', 'è la mia ultima carta di questo seme.'],
      ['Napoletana', 'asso, due e tre dello stesso seme.'],
    ],
    fonti: [PG('tressette/tressette.html', 'Tressette'), WP('Tressette')],
  },

  scopone: {
    chiave: 'Se puoi prendere, devi prendere. Le prese restano coperte: conta la memoria.',
    esempio: { riga: 'Prendi il cavallo, non il 5 e il 4.', presi: ['C9'],
      carte: [{ chi: 'Giochi', carte: ['D9'] }, { chi: 'In tavola', carte: ['S5', 'B4', 'C9'] }] },
    breve: [
      { ico: 'persone', testo: 'Siete in 4, a coppie: il compagno è di fronte.' },
      { ico: 'mazziere', testo: 'Di solito 10 carte a testa e tavola vuota.' },
      { ico: 'prese', testo: 'Prendi la carta uguale; se non c’è, la somma.' },
      { ico: 'scopa', testo: 'Se svuoti la tavola fai scopa: 1 punto.' },
      { ico: 'traguardo', testo: 'A fine smazzata si conta. Vince la coppia che arriva a 11.' },
    ],
    punti: PUNTI_SCOPA,
    passi: [
      'Siete in 4, due coppie, con il compagno di fronte. Ognuno riceve subito 10 carte e la tavola è vuota.',
      'Si prende come nella Scopa: la carta uguale o la somma. Se puoi prendere, devi farlo. Non si pesca.',
      'A fine smazzata contano carte, denari, settebello, primiera e scope. Vince la prima coppia che arriva a 11.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        '4 giocatori a coppie fisse, con il compagno di fronte.',
        'Di solito «10 a testa, tavola vuota (scopone scientifico)».',
        'Prima del via si può scegliere «9 a testa e 4 in tavola».',
        'Non si pesca: si gioca con le carte ricevute all’inizio.',
      ] },
      { titolo: 'Come si prende', punti: [
        'Prendi la carta uguale; se non c’è, più carte che sommate fanno il valore della tua.',
        'La carta uguale ha la precedenza sulla somma.',
        'Se puoi prendere, devi prendere.',
        'Le prese restano coperte: conta la memoria.',
      ], esempio: {
        testo: 'Giochi un cavallo, che vale 9. In tavola ci sono un 5, un 4 e un altro cavallo: devi prendere il cavallo, non il 5 e il 4.',
        carte: [{ chi: 'Giochi', carte: ['D9'] }, { chi: 'In tavola', carte: ['S5', 'B4', 'C9'] }],
      } },
      { titolo: 'Scopa', punti: [
        'Se svuoti la tavola fai **scopa**: 1 punto.',
        'Con l’ultima carta non si fa scopa.',
        'Le carte rimaste in tavola vanno a chi ha preso per ultimo.',
      ] },
      { titolo: 'Punti e fine', punti: [
        'A fine smazzata si contano carte, denari, settebello, primiera e scope, come nella Scopa.',
        PRIMIERA,
        'Vince la coppia che arriva a 11 con più punti. Se si è pari, si gioca ancora.',
      ] },
    ],
    carte: 'Per prendere: dall’asso (1) al 7 vale il numero, fante 8, cavallo 9, re 10.',
    parole: [
      ['Scopone scientifico', '10 carte a testa e la tavola vuota.'],
      ['Settebello', 'il sette di denari.'],
      ['Re bello, napola, napoleone', 'premi in più che si possono scegliere prima del via.'],
    ],
    fonti: [PG('fishing/scopone.html', 'Scopone'), WP('Scopone')],
  },

  rubamazzo: {
    chiave: 'Qui non si prende per somma: solo la carta di pari valore. Se puoi prendere dalla tavola, devi fare una presa.',
    esempio: { riga: 'Prendi il 5. Il 2 e il 3 restano.', presi: ['C5'],
      carte: [{ chi: 'Giochi', carte: ['D5'] }, { chi: 'In tavola', carte: ['C5', 'B2', 'S3'] }] },
    breve: [
      { ico: 'mazziere', testo: '3 carte a testa, 4 scoperte in tavola.' },
      { ico: 'carte', testo: 'Giochi una carta e prendi dalla tavola quella di pari valore.' },
      { ico: 'prese', testo: 'Oppure rubi un mazzetto, se in cima c’è una carta uguale.' },
      { ico: 'mazzo', testo: 'Finite le carte in mano, se ne danno altre 3.' },
      { ico: 'traguardo', testo: 'Alla fine vince chi ha più carte.' },
    ],
    passi: [
      'Hai 3 carte; 4 sono scoperte in tavola. Quando finite le carte in mano, se ne danno altre 3.',
      'Giochi una carta: prendi dalla tavola quella di pari valore, oppure rubi il mazzetto di un altro se in cima c’è una carta uguale alla tua.',
      'Finite le carte, quelle rimaste in tavola vanno a chi ha preso per ultimo. Vince chi ha più carte.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Da 2 a 4 giocatori, ognuno per sé. Mazzo da 40 carte.',
        'Ognuno riceve 3 carte e 4 vanno scoperte in tavola.',
        'Quando tutti hanno finito le carte in mano, se ne danno altre 3 a testa.',
      ] },
      { titolo: 'Come si prende', punti: [
        'Prendi dalla tavola una carta di pari valore. Di solito non si prende per somma.',
        'Se puoi prendere dalla tavola, devi fare una presa: dalla tavola oppure rubando un mazzetto.',
        'Le carte che prendi formano il tuo mazzetto, con la carta giocata scoperta in cima.',
        'Di ogni mazzetto si vede solo la carta in cima.',
      ], esempio: {
        testo: 'Giochi un 5. In tavola c’è un 5: lo prendi. Il 2 e il 3 restano, anche se insieme fanno 5.',
        carte: [{ chi: 'Giochi', carte: ['D5'] }, { chi: 'In tavola', carte: ['C5', 'B2', 'S3'] }],
      } },
      { titolo: 'Rubare', punti: [
        'Se la tua carta è uguale a quella in cima al mazzetto di un avversario, puoi rubargli tutto il mazzetto.',
        'Rubare non è mai obbligatorio. Se nessuna tua carta prende dalla tavola, puoi lasciare in tavola quella che vuoi.',
      ], esempio: {
        testo: 'In cima al mazzetto di Bruno c’è un re. Giochi un re: prendi tutto il mazzetto di Bruno.',
        carte: [{ chi: 'Giochi', carte: ['B10'] }, { chi: 'Bruno', carte: ['C10'] }],
      } },
      { titolo: 'Chi vince', punti: [
        'Si gioca una sola smazzata.',
        'Alla fine, le carte rimaste in tavola vanno a chi ha preso per ultimo.',
        'Vince chi ha più carte.',
      ] },
    ],
    carte: 'Conta solo il valore: un 5 prende un 5, un re prende un re. Il seme non conta.',
    parole: [
      ['Mazzetto', 'le carte prese da un giocatore, con l’ultima scoperta in cima.'],
      ['Rubare', 'prendere tutto il mazzetto di un altro con la carta uguale alla sua cima.'],
    ],
    fonti: [PG('fishing/bundle.html', 'Stealing Bundles (Rubamazzo)'), WP('Rubamazzetto')],
  },

  tombola: {
    chiave: 'Ambo, terno, quaterna e cinquina valgono solo con i numeri sulla stessa riga.',
    esempio: { riga: 'Due numeri usciti sulla stessa riga: ambo.',
      carte: [{ chi: 'Una riga della cartella', segni: [{ t: '7', on: true }, '23', { t: '61', on: true }, '70', '88'] }] },
    breve: [
      { ico: 'telefono', testo: 'Hai le cartelle sul telefono: di solito 2.' },
      { ico: 'corona', testo: 'Il capotavola tiene il banco ed estrae i numeri da 1 a 90.' },
      { ico: 'spunta', testo: 'I numeri usciti si segnano da soli.' },
      { ico: 'punti', testo: 'Ogni premio va al primo che lo fa.' },
      { ico: 'traguardo', testo: 'La partita finisce con la tombola.' },
    ],
    puntiTitolo: 'I premi',
    punti: [{ nome: 'Numeri usciti sulla stessa riga', voci: [
      { tacche: [2, 5], nome: 'Ambo', valore: '2' }, { tacche: [3, 5], nome: 'Terno', valore: '3' },
      { tacche: [4, 5], nome: 'Quaterna', valore: '4' }, { tacche: [5, 5], nome: 'Cinquina', valore: '5' },
    ] }, { nome: 'Tutta la cartella', voci: [
      { tacche: [15, 15], nome: 'Tombola', valore: '15' },
    ] }],
    passi: [
      'Ognuno ha le sue cartelle sul telefono: 2, se non si cambia la regola. Il capotavola tiene il banco ed estrae i numeri da 1 a 90.',
      'I numeri usciti si segnano da soli, sulle cartelle e sul tabellone della TV.',
      'I premi vanno in ordine: ambo, terno, quaterna e cinquina sulla stessa riga, poi tombola con tutta la cartella. Ogni premio va al primo che lo fa.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Da 2 a 30 giocatori.',
        'Ognuno ha 2 cartelle, se non si cambia la regola. Ogni cartella ha 15 numeri su 3 righe, 5 per riga.',
        'Il capotavola tiene il banco: estrae i numeri e ha anche lui le sue cartelle.',
      ] },
      { titolo: 'L’estrazione', punti: [
        'Il banco estrae i numeri da 1 a 90.',
        'I numeri usciti si segnano da soli sulle cartelle e sul tabellone della TV.',
        'Il tabellone serve solo a vedere i numeri usciti: non gioca.',
      ] },
      { titolo: 'I premi', passi: [
        'Ambo: 2 numeri sulla stessa riga.',
        'Terno: 3 numeri sulla stessa riga.',
        'Quaterna: 4 numeri sulla stessa riga.',
        'Cinquina: 5 numeri sulla stessa riga.',
        'Tombola: tutti i 15 numeri della cartella.',
      ], punti: [
        'Ogni premio va al primo che lo fa.',
        'Se lo fanno in più persone con lo stesso numero, lo dividono.',
        'Di solito puoi fare più premi sulla stessa riga, uno dopo l’altro.',
        'I premi sono solo onori, senza valore.',
      ], esempio: {
        testo: 'Sulla prima riga hai il 7, il 23 e il 61. Escono il 7 e il 61: hai fatto ambo. Su due righe diverse non varrebbe.',
      } },
      { titolo: 'Fine', punti: [
        'La partita finisce con la tombola.',
        'Con il tombolino si continua per una seconda tombola.',
      ] },
    ],
    parole: [
      ['Ambo, terno, quaterna, cinquina', 'due, tre, quattro o cinque numeri usciti sulla stessa riga.'],
      ['Tombola', 'tutti i 15 numeri di una cartella.'],
      ['Tombolino', 'la seconda tombola, se si sceglie di continuare.'],
    ],
    fonti: [WP('Tombola')],
  },

  trentuno: {
    chiave: 'Contano solo le carte dello stesso seme: due assi di semi diversi fanno 11, non 22.',
    esempio: { riga: 'Stesso seme: 31. Semi diversi: solo 11.',
      carte: [{ chi: '31', carte: ['C1', 'C10', 'C8'] }, { chi: '11', carte: ['D1', 'B1', 'S10'] }] },
    breve: [
      { ico: 'mazziere', testo: '3 carte e 3 vite a testa.' },
      { ico: 'mazzo', testo: 'A turno peschi dal mazzo o dal pozzo, poi scarti.' },
      { ico: 'voce', testo: 'Al posto di pescare puoi bussare: è l’ultimo giro.' },
      { ico: 'vita', testo: 'Chi ha il punteggio più basso perde una vita.' },
      { ico: 'traguardo', testo: 'Senza vite esci. Vince l’ultimo rimasto.' },
    ],
    puntiTitolo: 'Le carte',
    punti: [{ nome: 'Si sommano solo le carte dello stesso seme', voci: [
      { carte: ['C1'], nome: 'Asso', valore: '11' }, { carte: ['C10', 'C9', 'C8'], nome: 'Figure', valore: '10' },
      { carte: ['C7', 'C4', 'C2'], nome: 'Dal 7 al 2', valore: 'il numero' },
    ] }],
    puntiNota: 'Con 31 mostri le carte: tutti gli altri perdono una vita.',
    passi: [
      'Hai 3 carte. Il tuo punteggio è la somma delle carte di un solo seme: asso 11, figure 10.',
      'A turno prendi una carta, dal mazzo o dal pozzo, e ne scarti una. Con 31 mostri le carte: gli altri perdono una vita.',
      'Al posto di pescare puoi bussare: è l’ultimo giro, poi chi ha il punteggio più basso perde una vita. Vince l’ultimo rimasto.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Da 2 a 8 giocatori, mazzo da 40 carte.',
        'Ognuno ha 3 vite e riceve 3 carte coperte.',
        'Il mazzo va al centro. Accanto si scopre una carta: è il pozzo.',
      ] },
      { titolo: 'Il turno', punti: [
        'Prendi la carta in cima al mazzo o quella in cima al pozzo, poi scarti una carta sul pozzo.',
        'La carta presa dal pozzo non si scarta nello stesso turno.',
        'Se dopo lo scarto hai 31, mostri le carte e la mano finisce: tutti gli altri perdono una vita.',
        'Chi riceve 31 dal mazziere lo mostra subito.',
      ], esempio: {
        testo: 'Asso, re e fante di coppe: 31. Asso di denari, asso di bastoni e re di spade: 11.',
        carte: [{ chi: '31', carte: ['C1', 'C10', 'C8'] }, { chi: '11', carte: ['D1', 'B1', 'S10'] }],
      } },
      { titolo: 'Bussare', punti: [
        'Al tuo turno, al posto di pescare, puoi bussare: tieni le carte che hai.',
        'Di solito al primo giro non si bussa.',
        'Gli altri giocano ancora un turno a testa, poi si scoprono le carte.',
        'Chi ha il punteggio più basso perde una vita. Se sono più d’uno, la perdono tutti.',
        'Se uno dei più bassi è chi ha bussato, di solito perde la vita lui solo.',
        'Se nell’ultimo giro un altro fa 31, di solito chi ha bussato non perde la vita.',
      ] },
      { titolo: 'Mazzo finito', punti: [
        'Puoi prendere dal pozzo, bussare o mettere le carte in tavola.',
        'Con le carte in tavola la mano finisce: il più basso perde una vita.',
      ] },
      { titolo: 'Vite e fine', punti: [
        'Chi resta senza vite esce. Vince l’ultimo rimasto.',
        'Se tutti quelli rimasti perderebbero l’ultima vita insieme, si rigioca la mano.',
        'Le vite sono segnalini senza valore.',
      ] },
    ],
    carte: 'Asso 11. Re, cavallo e fante 10. Dal 7 al 2 il loro numero. Si sommano solo le carte dello stesso seme.',
    parole: [
      ['Bussare', 'chiudere il giro al posto di pescare: gli altri giocano ancora una volta.'],
      ['Pozzo', 'le carte scartate, scoperte: si può prendere solo quella in cima.'],
      ['Mazziere', 'chi dà le carte. Comincia chi viene dopo di lui.'],
    ],
    fonti: [WP('Trentuno_(gioco)', 'Trentuno'), PG('draw/scat.html', 'Thirty-One (Scat)')],
  },
  cucu: {
    chiave: 'Chi ha un re dice «cucù!»: con lui non si scambia.',
    esempio: { riga: 'Ha un re: lo scambio non si fa.',
      carte: [{ chi: 'Tu', carte: ['B4'] }, { chi: 'Chi viene dopo', carte: ['C10'], segno: 'Cucù!' }] },
    breve: [
      { ico: 'mazziere', testo: 'Una carta coperta e 3 vite a testa.' },
      { ico: 'scambia', testo: 'A turno tieni la carta o la scambi con chi viene dopo.' },
      { ico: 'mazzo', testo: 'Il mazziere, per ultimo, può cambiarla con una del mazzo.' },
      { ico: 'scopri', testo: 'Si scoprono le carte: la più bassa perde una vita.' },
      { ico: 'traguardo', testo: 'Senza vite esci. Vince l’ultimo rimasto.' },
    ],
    puntiTitolo: 'Le carte',
    punti: [{ voci: [
      { carte: ['B1'], nome: 'La più bassa', valore: 'asso' }, { carte: ['B10'], nome: 'La più alta', valore: 're' },
    ] }],
    puntiNota: 'Il seme non conta.',
    passi: [
      'Ognuno riceve una carta coperta. Il re è la più alta, l’asso la più bassa; il seme non conta.',
      'A turno tieni la carta o la scambi con chi viene dopo di te. Se lui ha un re dice «cucù!» e lo scambio non si fa. Il mazziere, per ultimo, può cambiare la sua con una carta del mazzo.',
      'Si scoprono le carte: chi ha la più bassa perde una vita. Chi resta senza vite esce; vince l’ultimo rimasto.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Da 3 a 20 giocatori, mazzo da 40 carte.',
        'Ognuno ha 3 vite e riceve una carta coperta.',
      ] },
      { titolo: 'Il turno', punti: [
        'Tieni la tua carta, oppure la scambi con quella di chi viene dopo di te.',
        'Se chi viene dopo ha un re, dice «cucù!» e non scambia.',
        'Di solito il cavallo si scambia come le altre carte.',
        'Il mazziere gioca per ultimo: tiene la sua carta o ne prende una dal mazzo. Se dal mazzo esce un re, tiene la sua.',
      ] },
      { titolo: 'Vite e fine', punti: [
        'Alla fine si scoprono tutte le carte.',
        'Chi ha la carta più bassa perde una vita. Se sono più d’uno, la perdono tutti.',
        'Se tutti quelli rimasti perderebbero l’ultima vita insieme, si rigioca la mano.',
        'Chi resta senza vite esce. Vince l’ultimo rimasto.',
        'Le vite sono segnalini senza valore.',
      ], esempio: {
        testo: 'Anna e Bruno hanno un 2, tu un fante: Anna e Bruno perdono una vita tutti e due.',
        carte: [{ chi: 'Anna', carte: ['C2'] }, { chi: 'Bruno', carte: ['S2'] }, { chi: 'Tu', carte: ['B8'] }],
      } },
    ],
    carte: 'Dalla più bassa: asso, 2, 3, 4, 5, 6, 7, fante, cavallo, re. Il seme non conta.',
    parole: [
      ['Cucù', 'quello che dice chi ha il re: lo scambio non si fa.'],
      ['Mazziere', 'chi dà le carte e gioca per ultimo.'],
    ],
    fonti: [PG('cuckoo/cuckoo.html', 'Cuckoo (Cucù)'), WP('Cucù_(gioco_di_carte)', 'Cucù')],
  },

  asino: {
    chiave: 'La carta del vicino si pesca coperta: non la scegli, la trovi.',
    esempio: { riga: 'Scarti i due sette. Restano il re e il 4.', presi: ['D7', 'S7'],
      carte: [{ chi: 'Tu', carte: ['D7', 'S7', 'C10', 'B4'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Si toglie una carta coperta e si danno tutte le altre.' },
      { ico: 'scarta', testo: 'Scarti le coppie di carte dello stesso valore.' },
      { ico: 'carte', testo: 'A turno peschi una carta coperta da chi ha giocato prima di te.' },
      { ico: 'spunta', testo: 'Chi finisce le carte è salvo.' },
      { ico: 'traguardo', testo: 'Chi resta con l’ultima carta è l’asino.' },
    ],
    passi: [
      'Si toglie una carta dal mazzo senza guardarla e si danno tutte le altre. Ognuno scarta le coppie di carte dello stesso valore.',
      'A turno peschi una carta coperta da chi ha giocato prima di te. Se fa coppia con una delle tue, la coppia si scarta.',
      'Chi finisce le carte è salvo. Chi resta con l’ultima carta, quella senza gemella, è l’asino.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Da 2 a 8 giocatori, mazzo da 40 carte.',
        'Il mazziere toglie una carta senza farla vedere a nessuno, poi dà tutte le altre, una per volta.',
        'Qualcuno può avere una carta in meno: va bene così.',
        'Ognuno scarta le coppie dello stesso valore: due assi, due re, due cinque. Il seme non conta.',
      ], esempio: {
        testo: 'Hai due sette, un re e un 4: scarti i due sette e resti con il re e il 4.',
        carte: [{ chi: 'Tu', carte: ['D7', 'S7', 'C10', 'B4'] }],
      } },
      { titolo: 'Il turno', punti: [
        'Comincia chi ha più carte in mano.',
        'Peschi una carta coperta dal giocatore alla tua sinistra, che è quello che ha appena giocato.',
        'Se la carta fa coppia con una delle tue, la coppia si scarta.',
        'Poi tocca al giocatore alla tua destra.',
        'Qui le carte coperte si mescolano a ogni turno: nessuno sa dov’è finita una carta.',
      ] },
      { titolo: 'Fine', punti: [
        'Chi resta senza carte è salvo e non gioca più.',
        'Alla fine resta una carta sola, senza gemella: chi ce l’ha è l’asino.',
      ] },
    ],
    parole: [
      ['Asino', 'chi resta con l’ultima carta, e la carta stessa.'],
      ['Coppia', 'due carte dello stesso valore, di qualunque seme.'],
      ['Salvo', 'chi ha finito le carte.'],
    ],
    fonti: [WP('Asino_(gioco_di_carte)', 'Asino')],
  },

  oca: {
    chiave: 'Alla 63 si arriva con il tiro giusto: i punti in più si fanno all’indietro.',
    esempio: { riga: 'Tre passi fino alla 63, poi due indietro.',
      carte: [{ chi: 'Sei alla', segni: ['60'] }, { chi: 'Fai', segni: ['5'] }, { chi: 'Ti fermi alla', segni: [{ t: '61', on: true }] }] },
    breve: [
      { ico: 'gioca', testo: 'Tutte le pedine partono dal via.' },
      { ico: 'dado', testo: 'A turno lanci due dadi e avanzi della somma.' },
      { ico: 'avanti', testo: 'Su un’oca avanzi ancora dello stesso tiro.' },
      { ico: 'ferma', testo: 'Le altre caselle disegnate ti spostano o ti fermano.' },
      { ico: 'traguardo', testo: 'Vince chi arriva per primo alla 63.' },
    ],
    puntiTitolo: 'Le caselle',
    punti: [{ nome: 'Le oche', segni: ['5', '9', '14', '18', '23', '27', '32', '36', '41', '45', '50', '54', '59'] }, { nome: 'Le altre', voci: [
      { segno: '6', nome: 'Ponte', valore: 'vai alla 12' }, { segno: '19', nome: 'Locanda', valore: 'salti un turno' },
      { segno: '31', nome: 'Pozzo', valore: 'fermo finché arriva un altro' }, { segno: '52', nome: 'Prigione', valore: 'fermo finché arriva un altro' },
      { segno: '42', nome: 'Labirinto', valore: 'torni alla 39' }, { segno: '58', nome: 'Scheletro', valore: 'torni al via' },
    ] }],
    passi: [
      'Tutte le pedine partono dal via. A turno lanci due dadi e avanzi della somma.',
      'Se arrivi su un’oca avanzi ancora dello stesso tiro. Le altre caselle disegnate ti spostano o ti fermano.',
      'Vince chi arriva per primo alla casella 63.',
    ],
    sezioni: [
      { titolo: 'Il turno', punti: [
        'Lanci due dadi e avanzi della somma.',
        'Se arrivi su una casella occupata prendi il posto: l’altra pedina va nella casella da cui sei partito.',
        'Il primo a lanciare si tira a sorte.',
      ] },
      { titolo: 'Le oche', punti: [
        'Le oche sono alle caselle 5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54 e 59.',
        'Chi arriva su un’oca avanza ancora dello stesso tiro. Se trova un’altra oca, avanza ancora.',
        'Dal via, con 6 e 3 vai alla 26 e con 5 e 4 vai alla 53: con le oche arriveresti subito alla 63.',
      ], esempio: {
        testo: 'Sei alla 7 e fai 2: arrivi alla 9, un’oca. Avanzi ancora di 2 e ti fermi alla 11.',
      } },
      { titolo: 'Le caselle', punti: [
        '6, il ponte: vai alla 12.',
        '19, la locanda: salti un turno.',
        '31, il pozzo, e 52, la prigione: resti fermo finché un altro arriva lì e prende il tuo posto.',
        '42, il labirinto: torni alla 39.',
        '58, lo scheletro: torni al via.',
        'Se siete in due e siete fermi tutti e due, tornate liberi.',
      ] },
      { titolo: 'Fine', punti: [
        'Alla 63 si arriva con il tiro giusto.',
        'Se il tiro è troppo alto, arrivi alla 63 e torni indietro dei punti in più.',
        'Se tornando indietro trovi un’oca, vai ancora indietro dello stesso tiro.',
      ], esempio: {
        testo: 'Sei alla 60 e fai 5: tre passi fino alla 63, poi due indietro. Ti fermi alla 61.',
      } },
    ],
    parole: [
      ['Via', 'la casella di partenza, prima della 1.'],
      ['Oca', 'la casella che fa ripetere il tiro.'],
    ],
    fonti: [WP('Gioco_dell%27oca', 'Gioco dell’oca')],
  },

  'sette-e-mezzo': {
    chiave: 'Avvicinati a sette e mezzo senza superarlo: se lo superi, sballi e perdi il gettone.',
    esempio: { riga: '6 e mezzo. Con il 2 fai 8 e mezzo: hai sballato.',
      carte: [{ chi: 'Hai', carte: ['C6', 'S9'] }, { chi: 'Poi', carte: ['B2'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Una carta coperta a testa e un gettone in gioco.' },
      { ico: 'carte', testo: 'A turno chiedi carta o stai.' },
      { ico: 'ferma', testo: 'Oltre sette e mezzo sballi: il gettone va al banco.' },
      { ico: 'gettone', testo: 'Per ultimo gioca il banco: con più punti di lui ricevi un gettone.' },
      { ico: 'traguardo', testo: 'Dopo 10 mani vince chi ha più gettoni.' },
    ],
    puntiTitolo: 'Le carte',
    punti: [{ voci: [
      { carte: ['C1'], nome: 'Asso', valore: '1' }, { carte: ['C2', 'C5', 'C7'], nome: 'Dal 2 al 7', valore: 'il numero' },
      { carte: ['S8', 'S9', 'S10'], nome: 'Figure', valore: 'mezzo' }, { carte: ['D10'], nome: 'Re di denari', valore: 'matta' },
    ] }],
    passi: [
      'Ognuno riceve una carta coperta e mette in gioco un gettone. Asso 1, dal 2 al 7 il loro numero, figure mezzo punto; il re di denari è la matta.',
      'A turno chiedi carta o stai. Se superi sette e mezzo hai sballato e il gettone va al banco.',
      'Alla fine gioca il banco: chi ha più punti del banco riceve un gettone, chi ne ha uguali o meno lo cede. Dopo 10 mani vince chi ha più gettoni.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Da 2 a 12 giocatori. Uno tiene il banco e ognuno gioca contro di lui.',
        'Il primo banco è il capotavola.',
        'Ognuno riceve una carta coperta e mette in gioco un gettone, senza valore.',
      ] },
      { titolo: 'Il turno', punti: [
        'A turno chiedi carta o stai. Le carte che chiedi arrivano scoperte.',
        'Se superi sette e mezzo, **sballi** e perdi il gettone.',
        'Di solito la prima carta non si cambia, nemmeno se è un 3 o un 4.',
      ], esempio: {
        testo: 'Hai un 6 e chiedi carta: arriva un cavallo, mezzo punto. Ora hai 6 e mezzo. Se chiedi ancora e arriva un 2, hai 8 e mezzo: hai sballato.',
        carte: [{ chi: 'Hai', carte: ['C6', 'S9'] }, { chi: 'Poi', carte: ['B2'] }],
      } },
      { titolo: 'Il banco', punti: [
        'Il banco gioca per ultimo.',
        'Se sballa, dà un gettone a chi è rimasto in gioco.',
        'Se non sballa, prende il gettone di chi ha punti uguali o meno e ne dà uno a chi ha di più.',
      ] },
      { titolo: 'Il reale', punti: [
        'Sette e mezzo con 2 carte, un sette e una figura, è «reale».',
        'Vale doppio e fa passare il banco.',
      ] },
      { titolo: 'Gettoni e fine', punti: [
        'Si giocano 10 mani. Vince chi ha più gettoni.',
        'Chi finisce i gettoni guarda la partita.',
        'I gettoni sono di gioco: non si comprano e non si vincono.',
      ] },
    ],
    carte: 'Asso 1, dal 2 al 7 il loro numero; fante, cavallo e re mezzo punto. Il re di denari è la matta: vale quanto ti conviene.',
    parole: [
      ['Sballare', 'superare sette e mezzo.'],
      ['Banco', 'chi gioca per ultimo contro tutti gli altri.'],
      ['Matta', 'il re di denari, che vale quanto ti conviene.'],
    ],
    fonti: [PG('banking/sette_e_mezzo.html', 'Sette e mezzo'), WP('Sette_e_mezzo')],
  },

  'mercante-in-rete': {
    chiave: 'Quando il mercante scopre una figura, chi ha la gemella la perde. Le carte che restano alla fine prendono i premi.',
    breve: [
      { ico: 'gettone', testo: 'Ricevi carte figura e gettoni. Una parte dei gettoni va nei premi.' },
      { ico: 'voce', testo: 'Il mercante mette all’asta le carte avanzate.' },
      { ico: 'scopri', testo: 'Poi scopre le sue carte: chi ha la figura uguale la perde.' },
      { ico: 'scambia', testo: 'Intanto puoi vendere e comprare carte.' },
      { ico: 'traguardo', testo: 'Alla fine chi ha la gemella di una carta premio prende quel premio.' },
    ],
    puntiTitolo: 'I gettoni',
    punti: [{ voci: [
      { ico: 'gettone', nome: 'Gettoni nei premi, a testa', valore: '5' }, { nome: 'Carte premio', valore: '3' },
      { nome: 'Rilanci all’asta', valore: '1, 2 o 5' },
    ] }],
    puntiNota: 'Vince chi ha più gettoni.',
    passi: [
      'Ognuno riceve alcune carte figura e dei gettoni senza valore; una parte dei gettoni va nei premi. Il mercante è il capotavola e gioca anche lui.',
      'Il mercante mette all’asta le carte avanzate, poi scopre le sue carte una alla volta: chi ha la figura uguale la perde. Intanto si possono vendere e comprare carte.',
      'Alla fine si scoprono le carte premio, dalla più piccola alla più ricca: chi ha la figura uguale prende il premio. Vince chi ha più gettoni.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Da 3 a 20 giocatori. Si usano 2 mazzi uguali di 40 figure disegnate da Desco: uno per i giocatori, uno per il mercante.',
        'Il mercante è il capotavola, e gioca anche lui.',
        'Ognuno mette 5 gettoni nei premi e riceve lo stesso numero di carte, che tiene scoperte.',
        'Le carte di tutti si vedono, anche sulla TV.',
        'Dal mazzo del mercante si mettono da parte, coperte, 3 carte premio.',
      ] },
      { titolo: 'L’asta', punti: [
        'Le carte avanzate si vendono all’asta, da 1 a 3 alla volta.',
        'Si rilancia di 1, 2 o 5 gettoni. Il mercante aggiudica.',
        'I gettoni offerti vanno nei premi.',
      ] },
      { titolo: 'La scoperta', punti: [
        'Il mercante scopre le sue carte una alla volta.',
        'Chi ha la figura uguale perde la sua carta.',
        'Intanto puoi vendere le tue carte agli altri e comprare le loro.',
      ] },
      { titolo: 'Premi e fine', punti: [
        'Alla fine si scoprono le carte premio, dalla più piccola alla più ricca.',
        'Chi ha la gemella di una carta premio prende quel premio.',
        'Vince chi ha più gettoni.',
        'I gettoni sono di gioco: non si comprano e non si vincono.',
      ] },
    ],
    parole: [
      ['Mercante', 'chi scopre le carte e batte l’asta: il capotavola.'],
      ['Carte premio', 'le carte coperte che alla fine danno i premi.'],
    ],
    fonti: [WP('Mercante_in_fiera', 'Mercante in fiera')],
  },

  // Il quiz non ha un regolamento di tradizione (la voce di Wikipedia non dà regole): qui c'è quello che fa il motore
  // (games/quiz/rules.js). Le domande sono scritte da Desco (games/quiz/domande.js).
  quiz: {
    chiave: 'Rispondi una volta sola: la risposta non si cambia.',
    breve: [
      { ico: 'tv', testo: 'La TV mostra una domanda e 4 risposte. Una sola è giusta.' },
      { ico: 'telefono', testo: 'Rispondi dal telefono. Gli altri vedono solo che hai risposto.' },
      { ico: 'scopri', testo: 'Quando hanno risposto tutti si scopre la risposta giusta.' },
      { ico: 'punti', testo: 'Ogni risposta giusta vale 1 punto.' },
      { ico: 'traguardo', testo: 'Dopo l’ultima domanda vince chi ha più punti.' },
    ],
    punti: [{ voci: [
      { nome: 'Risposta giusta', valore: '1' }, { nome: 'Risposta sbagliata', valore: '0' }, { nome: 'Nessuna risposta', valore: '0' },
    ] }],
    passi: [
      'La TV mostra una domanda e 4 risposte. Una sola è giusta.',
      'Ognuno sceglie la risposta dal telefono. Gli altri vedono solo che hai risposto.',
      'Quando hanno risposto tutti si scopre la risposta giusta: vale 1 punto. Vince chi ha più punti.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Da 2 a 30 giocatori, ognuno per sé.',
        'Le domande sono 10, se non si cambia la regola. Parlano di Natale, Capodanno, Epifania, cucina delle feste, inverno e giochi di carte.',
        'Domande e ordine delle risposte cambiano a ogni partita.',
      ] },
      { titolo: 'La domanda', passi: [
        'La domanda e le 4 risposte compaiono sulla TV e sui telefoni.',
        'Ognuno tocca la sua risposta. Non si cambia.',
        'Quando hanno risposto tutti, la risposta giusta si scopre da sola.',
        'Il capotavola passa alla domanda dopo.',
      ], punti: [
        'Non c’è un tempo: se qualcuno tarda, il capotavola chiude la domanda.',
        'Chi non ha risposto non prende punti.',
      ] },
      { titolo: 'I punti', punti: [
        'Ogni risposta giusta vale 1 punto.',
        'Rispondere per primi non dà punti in più.',
        'Una risposta sbagliata non toglie punti.',
      ] },
      { titolo: 'Fine', punti: [
        'Dopo l’ultima domanda vince chi ha più punti.',
        'Se i primi sono pari, vincono insieme.',
      ] },
    ],
    parole: [
      ['Chiudere la domanda', 'il capotavola scopre la risposta giusta senza aspettare chi manca.'],
    ],
    fonti: [WP('Quiz')],
  },
  'nomi-cose-citta': {
    chiave: 'Una parola che ha scritto anche un altro vale la metà: cerca quella a cui nessuno pensa.',
    esempio: { riga: 'Lettera M, frutta: Anna e Bruno 5 punti, Carla 10.',
      carte: [{ chi: 'Anna', segni: ['mela'] }, { chi: 'Bruno', segni: ['mela'] }, { chi: 'Carla', segni: [{ t: 'mango', on: true }] }] },
    breve: [
      { ico: 'matita', testo: 'Esce una lettera: scrivi una parola per ogni categoria.' },
      { ico: 'voce', testo: 'Il primo che le ha scritte tutte dice «Finito».' },
      { ico: 'ferma', testo: 'Gli altri si fermano e consegnano quello che hanno.' },
      { ico: 'scopri', testo: 'Si confrontano le parole, una categoria alla volta.' },
      { ico: 'traguardo', testo: 'Dopo l’ultima manche vince chi ha più punti.' },
    ],
    punti: [{ voci: [
      { nome: 'Parola che hai scritto solo tu', valore: '10' }, { nome: 'Stessa parola di un altro', valore: '5' },
      { nome: 'Sei l’unico con una parola valida', valore: '20' }, { nome: 'Mancante o annullata', valore: '0' },
    ] }],
    passi: [
      'Esce una lettera. Scrivi una parola per ogni categoria, tutte con quella lettera.',
      'Il primo che le ha scritte tutte dice «Finito»: gli altri si fermano e consegnano quello che hanno.',
      'Si confrontano le parole, una categoria alla volta, e si contano i punti. Dopo l’ultima manche vince chi ha più punti.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Da 2 a 20 giocatori, ognuno per sé.',
        'Si giocano 5 manche con 5 categorie: nomi, cose, città, animali, frutta.',
        'A ogni manche esce una lettera nuova. Non escono mai H, J, K, Q, W, X, Y, Z.',
      ] },
      { titolo: 'La manche', punti: [
        'Scrivi una parola per categoria. Ogni parola comincia con la lettera uscita.',
        'Chi le scrive tutte per primo tocca «Finito» e la manche si chiude.',
        'Gli altri consegnano le parole che hanno già scritto.',
        'Se nessuno riesce a finire, il capotavola ferma la manche.',
      ] },
      { titolo: 'Il confronto', punti: [
        'Si guarda una categoria alla volta.',
        'Se una parola non ti convince, toccala: per te non vale.',
        'La parola è annullata se la tocca più della metà di chi non l’ha scritta. In 2 basta l’altro giocatore.',
        'Maiuscole e accenti non contano: «Cantù» e «cantu» sono la stessa parola.',
      ] },
      { titolo: 'I punti', punti: [
        '**10 punti** per una parola che hai scritto solo tu.',
        '**5 punti** se un altro ha scritto la stessa parola.',
        '**20 punti** se in quella categoria sei l’unico ad avere una parola valida.',
        'Nessun punto per una parola mancante, annullata o con un’altra iniziale.',
      ], esempio: {
        testo: 'Lettera M, categoria frutta. Anna e Bruno scrivono «mela», Carla scrive «mango»: Anna e Bruno prendono 5 punti, Carla 10.',
      } },
    ],
    parole: [
      ['Manche', 'un giro con una lettera: si scrive, si confronta, si contano i punti.'],
      ['Finito', 'quello che dice chi ha riempito tutte le categorie: chiude la manche.'],
    ],
    fonti: [WP('Nomi,_cose,_città')],
  },
  // Mimi: tradizione orale (games/mimi/rules.js dice che cosa è stato riletto e che cosa è una scelta nostra)
  mimi: {
    chiave: 'Chi mima non parla e non indica oggetti. La parola la vede solo lui, sul suo telefono.',
    breve: [
      { ico: 'persone', testo: 'Due squadre: i Gialli e gli Azzurri.' },
      { ico: 'gioca', testo: 'Chi mima tocca «Via»: parte il tempo e vede la parola.' },
      { ico: 'voce', testo: 'Solo la sua squadra indovina, a voce.' },
      { ico: 'spunta', testo: 'Parola indovinata: 1 punto, e ne arriva un’altra.' },
      { ico: 'traguardo', testo: 'Vince la squadra che indovina più parole.' },
    ],
    punti: [{ voci: [
      { nome: 'Indovinata', valore: '1' }, { nome: 'Passo', valore: '0' }, { nome: 'Rimasta a tempo scaduto', valore: '0' },
    ] }],
    passi: [
      'Due squadre: i Gialli e gli Azzurri. A turno uno mima, e solo la sua squadra indovina, a voce.',
      'Chi mima tocca «Via» e vede la parola. Se la squadra la indovina tocca «Indovinata» e ne arriva un’altra.',
      'Quando il tempo scade tocca all’altra squadra. Vince la squadra che indovina più parole.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Da 4 a 20 giocatori, in due squadre: i posti si alternano, uno giallo e uno azzurro.',
        'In 4 il capotavola può cambiare le coppie prima di cominciare.',
        'Se siete dispari, una squadra ha una persona in più.',
        'Le parole sono di Desco: animali, mestieri, azioni, sport e giochi, cose di casa, feste.',
      ] },
      { titolo: 'Il turno', passi: [
        'Chi mima tocca «Via»: parte il tempo e sul suo telefono compare la parola.',
        'Mima senza parlare. La sua squadra dice le parole ad alta voce.',
        'Parola indovinata: tocca «Indovinata». Vale 1 punto e ne arriva un’altra.',
        'Parola troppo difficile: tocca «Passo». Niente punto, ne arriva un’altra.',
        'Quando il tempo scade il turno finisce. La parola rimasta non vale.',
      ] },
      { titolo: 'Non vale', punti: [
        'Parlare, fare versi o muovere le labbra.',
        'Indicare un oggetto nella stanza.',
        'Scrivere lettere nell’aria.',
        'Suggerire, se sei dell’altra squadra.',
      ] },
      { titolo: 'Turni e fine', punti: [
        'Le squadre mimano una volta per una. Dentro la squadra si mima a turno.',
        'In un giro mimano tutti una volta. Se siete dispari, nella squadra più piccola qualcuno mima una volta in più.',
        'Finiti i giri vince la squadra con più parole. Si può finire pari.',
        'Se il telefono di chi mima si spegne, il capotavola chiude il turno.',
      ] },
      { titolo: 'Usi di casa', punti: [
        'Il mimo si gioca a voce e ogni casa ha le sue regole. Qui valgono due usi comuni.',
        'Più parole in un turno: indovinata una, ne arriva subito un’altra.',
        '«Passo» quante volte vuoi, senza punto.',
      ] },
    ],
    parole: [
      ['Mimo', 'chi fa indovinare la parola con i gesti, senza parlare.'],
      ['Passo', 'lasci la parola e ne prendi un’altra, senza punto.'],
      ['Giro', 'tutti i turni che servono perché ognuno mimi una volta.'],
    ],
    fonti: [{ nome: 'Wikipedia in inglese · Charades', url: 'https://en.wikipedia.org/wiki/Charades' }],
  },
  // Dama italiana (games/dama/rules.js dice che cosa è stato riletto e che cosa no)
  dama: {
    chiave: 'Se puoi prendere, devi prendere. E la pedina non prende la dama.',
    breve: [
      { ico: 'persone', testo: 'In due: uno con il Bianco, uno con il Nero.' },
      { ico: 'gioca', testo: 'Muove per primo il Bianco.' },
      { ico: 'avanti', testo: 'La pedina va in avanti, di una casella.' },
      { ico: 'spunta', testo: 'Prendi saltando il pezzo vicino.' },
      { ico: 'traguardo', testo: 'Vince chi prende tutto o blocca l’altro.' },
    ],
    passi: [
      'Ognuno ha 12 pedine sulle caselle scure. Muove per primo il Bianco.',
      'A turno muovi un pezzo in diagonale, di una casella. Se puoi prendere, devi prendere.',
      'Vince chi prende tutti i pezzi dell’altro o lo lascia senza mosse.',
    ],
    sezioni: [
      { titolo: 'I pezzi', punti: [
        'La pedina muove in diagonale, solo in avanti, di una casella.',
        'La pedina che arriva sull’ultima riga diventa dama.',
        'La dama muove in diagonale di una casella, avanti e indietro.',
      ] },
      { titolo: 'La presa', punti: [
        'Prendi saltando un pezzo dell’altro che ti sta vicino, se la casella dietro è libera.',
        'Dalla casella dove arrivi continui a prendere finché puoi.',
        'La pedina prende solo in avanti e non prende la dama.',
        'La dama prende in tutte le direzioni.',
      ] },
      { titolo: 'Quale presa', passi: [
        'Devi prendere il maggior numero di pezzi.',
        'A parità, devi prendere con la dama.',
        'A parità, devi prendere più dame.',
        'A parità, la presa dove incontri prima una dama.',
      ] },
      { titolo: 'Fine', punti: [
        'Perde chi resta senza pezzi o non può più muovere.',
        'È patta se siete d’accordo, se la stessa posizione torna tre volte, o dopo 40 mosse a testa senza prese e senza muovere pedine.',
      ] },
    ],
    parole: [
      ['Pedina', 'il pezzo semplice: va solo in avanti.'],
      ['Dama', 'la pedina arrivata in fondo: va anche indietro.'],
      ['Patta', 'la partita finisce pari.'],
    ],
    fonti: [{ nome: 'Wikipedia in inglese · Italian draughts', url: 'https://en.wikipedia.org/wiki/Italian_draughts' }],
  },
  // Scacchi: regole FIDE (games/scacchi/rules.js dice che cosa è stato riletto e che cosa no)
  scacchi: {
    chiave: 'Non puoi mai lasciare il tuo re sotto scacco.',
    breve: [
      { ico: 'persone', testo: 'In due: uno con il Bianco, uno con il Nero.' },
      { ico: 'gioca', testo: 'Muove per primo il Bianco, poi una mossa a testa.' },
      { ico: 'spunta', testo: 'Prendi andando sulla casa di un pezzo dell’altro.' },
      { ico: 'corona', testo: 'Scacco: il re è attaccato e si deve salvare.' },
      { ico: 'traguardo', testo: 'Vince chi dà scacco matto.' },
    ],
    passi: [
      'Ognuno ha 16 pezzi: re, donna, 2 torri, 2 alfieri, 2 cavalli e 8 pedoni. Muove per primo il Bianco.',
      'A turno muovi un pezzo. Se arrivi su una casa con un pezzo dell’altro, lo prendi. Se il tuo re è sotto scacco, devi toglierlo dallo scacco.',
      'Vinci con lo scacco matto: il re dell’altro è sotto scacco e nessuna mossa lo salva.',
    ],
    sezioni: [
      { titolo: 'I pezzi', punti: [
        'Il re muove di una casa, in ogni direzione.',
        'La donna muove in riga, in colonna e in diagonale, di quante case vuole.',
        'La torre muove in riga e in colonna. L’alfiere muove in diagonale.',
        'Il cavallo muove a «L»: due case in un verso e una di lato. È l’unico che salta gli altri pezzi.',
        'Il pedone avanza di una casa. Alla sua prima mossa può avanzare di due. Prende solo in diagonale, in avanti.',
      ] },
      { titolo: 'Mosse speciali', punti: [
        'Promozione: il pedone che arriva in fondo diventa donna, torre, alfiere o cavallo. Scegli tu.',
        'Arrocco: il re va di due case verso una torre e la torre lo scavalca. Solo se re e torre non hanno mai mosso e tra loro non c’è niente.',
        'Non puoi arroccare se il re è sotto scacco, o se passa o arriva su una casa attaccata.',
        'Presa al varco: un pedone avanza di due case e finisce accanto a un tuo pedone. Puoi prenderlo come se avesse fatto un passo solo, ma solo subito.',
      ] },
      { titolo: 'Fine', punti: [
        'Scacco matto: vince chi lo dà. Vince anche chi resta quando l’altro abbandona.',
        'Stallo: chi deve muovere non ha mosse e non è sotto scacco. È patta.',
        'È patta anche se siete d’accordo, o se nessuno ha più i pezzi per dare matto.',
        'Puoi chiedere la patta se la stessa posizione torna per la terza volta, o dopo 50 mosse a testa senza prese e senza mosse di pedone.',
      ] },
    ],
    parole: [
      ['Scacco', 'il re è attaccato.'],
      ['Scacco matto', 'il re è attaccato e non si può salvare.'],
      ['Patta', 'la partita finisce pari.'],
      ['Stallo', 'nessuna mossa possibile, senza scacco: patta.'],
      ['Arrocco', 'la mossa che sposta insieme re e torre.'],
    ],
    fonti: [{ nome: 'FIDE · Laws of Chess', url: 'https://handbook.fide.com/chapter/E012023' },
      { nome: 'Wikipedia · Regole degli scacchi', url: 'https://it.wikipedia.org/wiki/Regole_degli_scacchi' }],
  },
  // Backgammon (games/backgammon/rules.js dice che cosa è stato riletto e che cosa no)
  backgammon: {
    chiave: 'Una pedina sola si può colpire. Due pedine insieme sono al sicuro.',
    breve: [
      { ico: 'persone', testo: 'In due, 15 pedine a testa.' },
      { ico: 'dado', testo: 'Lanci due dadi e muovi le pedine verso casa.' },
      { ico: 'ferma', testo: 'Non entri dove l’altro ha due pedine o più.' },
      { ico: 'spunta', testo: 'Colpisci la pedina sola: torna sulla barra.' },
      { ico: 'traguardo', testo: 'Vince chi fa uscire tutte le pedine.' },
    ],
    punti: [{ voci: [
      { ico: 'punti', nome: 'Partita semplice', valore: '1' }, { ico: 'punti', nome: 'Gammon', valore: '2' }, { ico: 'punti', nome: 'Backgammon', valore: '3' },
    ] }],
    passi: [
      'Il tavoliere ha 24 punte. I due muovono in versi opposti, ognuno verso la sua casa: le ultime 6 punte.',
      'A turno lanci due dadi. Ogni dado muove una pedina di quei passi.',
      'Quando tutte le tue pedine sono in casa cominci a farle uscire. Vince chi le fa uscire tutte e 15 per primo.',
    ],
    sezioni: [
      { titolo: 'Muovere', punti: [
        'Per cominciare si lancia un dado a testa. Chi fa di più muove per primo, con quei due numeri.',
        'Puoi usare tutti e due i dadi sulla stessa pedina.',
        'Puoi arrivare su una punta vuota, su una tua, o su una con una sola pedina dell’altro.',
        'Una punta con due o più pedine dell’altro è chiusa.',
        'Con un doppio muovi quattro volte quel numero.',
        'Devi usare tutti e due i dadi, se puoi. Se puoi usarne solo uno, deve essere il più alto.',
        'Se non puoi muovere, passi.',
      ] },
      { titolo: 'Colpire', punti: [
        'Se arrivi su una pedina sola dell’altro, la colpisci: va sulla barra.',
        'Chi ha pedine sulla barra deve prima farle rientrare, nella casa dell’altro.',
        'Rientri sulla punta che dice il dado, se non è chiusa.',
      ] },
      { titolo: 'Uscire', punti: [
        'Fai uscire una pedina dalla punta che dice il dado.',
        'Se su quella punta non ne hai, muovi una pedina da una punta più alta.',
        'Se non ne hai nemmeno più in alto, fai uscire la pedina più lontana.',
      ] },
      { titolo: 'I punti', punti: [
        'Partita semplice: 1 punto.',
        'Gammon: l’altro non ha fatto uscire nessuna pedina. Vale 2 punti.',
        'Backgammon: in più l’altro ha una pedina sulla barra o nella tua casa. Vale 3 punti.',
      ] },
    ],
    parole: [
      ['Punta', 'uno dei 24 triangoli del tavoliere.'],
      ['Casa', 'le ultime 6 punte del tuo percorso.'],
      ['Barra', 'la striscia in mezzo: lì aspettano le pedine colpite.'],
      ['Passi', 'quanti punti di dado ti mancano per far uscire tutto.'],
    ],
    fonti: [{ nome: 'Backgammon Galore · Rules of Backgammon', url: 'https://www.bkgm.com/rules.html' },
      { nome: 'Wikipedia in inglese · Backgammon', url: 'https://en.wikipedia.org/wiki/Backgammon' }],
  },
  // Domino: pagat (games/domino/rules.js dice che cosa è stato riletto e che cosa è una scelta nostra)
  domino: {
    chiave: 'Attacchi solo una tessera con il numero uguale a un estremo della fila.',
    breve: [
      { ico: 'persone', testo: 'Da 2 a 4, ognuno per sé.' },
      { ico: 'mazziere', testo: '7 tessere a testa in due, 5 in tre o in quattro.' },
      { ico: 'gioca', testo: 'A turno attacchi una tessera a un estremo della fila.' },
      { ico: 'mazzo', testo: 'Se non puoi, peschi dal mucchio.' },
      { ico: 'traguardo', testo: 'Chi finisce le tessere segna i punti degli altri.' },
    ],
    punti: [{ voci: [
      { ico: 'punti', nome: 'Ogni tessera rimasta', valore: 'i suoi numeri' },
    ] }],
    puntiNota: 'La tessera 6 e 4 vale 10 punti per chi vince la mano.',
    passi: [
      'In due prendi 7 tessere, in tre o in quattro 5. Le altre restano coperte: sono il mucchio.',
      'A turno attacchi una tessera a uno dei due estremi della fila, numero contro numero. Se non puoi, peschi dal mucchio.',
      'La mano finisce quando uno gioca l’ultima tessera, o quando nessuno può più giocare. Si contano i punti e si dà un’altra mano.',
    ],
    sezioni: [
      { titolo: 'Il turno', punti: [
        'Chi comincia la mano mette in tavola una tessera.',
        'Se non puoi giocare peschi finché trovi una tessera buona. Le ultime 2 del mucchio non si pescano: allora passi.',
        'La tessera si attacca con il numero uguale a quello dell’estremo.',
        'Puoi pescare anche se hai una tessera buona.',
        'Chi comincia la mano gioca la tessera che vuole.',
      ] },
      { titolo: 'I punti', punti: [
        'Ogni tessera vale la somma dei suoi due numeri.',
        'Chi gioca l’ultima tessera segna i punti rimasti in mano agli altri.',
        'A gioco bloccato vince la mano chi ha meno punti in mano: segna i punti degli altri meno i suoi.',
        'Se i punti più bassi sono pari, non segna nessuno.',
      ] },
      { titolo: 'Fine', punti: [
        'Vince chi arriva per primo ai punti scelti dal tavolo (di solito 100).',
        'La mano dopo la comincia il giocatore seguente.',
      ] },
    ],
    parole: [
      ['Tessera', 'il pezzo del domino, con due numeri da 0 a 6.'],
      ['Doppio', 'la tessera con due numeri uguali.'],
      ['Mucchio', 'le tessere coperte da cui si pesca.'],
      ['Gioco bloccato', 'nessuno può più attaccare una tessera.'],
    ],
    fonti: [
      { nome: 'pagat · Draw Dominoes', url: 'https://www.pagat.com/domino/line/draw.html' },
      { nome: 'pagat · Block Dominoes', url: 'https://www.pagat.com/domino/line/block.html' },
    ],
  },
  // Diecimila (games/diecimila/rules.js dice che cosa è stato riletto e che cosa no)
  diecimila: {
    chiave: 'Un lancio senza punti ti fa perdere tutti i punti del turno.',
    breve: [
      { ico: 'persone', testo: 'Da 2 a 8, ognuno per sé.' },
      { ico: 'dado', testo: 'Lanci sei dadi.' },
      { ico: 'spunta', testo: 'Tieni i dadi che fanno punti: 1, 5 e tris.' },
      { ico: 'ferma', testo: 'Ti fermi e segni, o rilanci gli altri dadi.' },
      { ico: 'traguardo', testo: 'Vince chi arriva a 10 000.' },
    ],
    punti: [{ voci: [
      { ico: 'dado', nome: 'Ogni 1', valore: '100' }, { ico: 'dado', nome: 'Ogni 5', valore: '50' },
      { ico: 'dado', nome: 'Tre 1', valore: '1000' }, { ico: 'dado', nome: 'Tre dadi uguali', valore: '×100' },
    ] }],
    puntiNota: 'Tre 4 valgono 400, tre 6 valgono 600.',
    passi: [
      'Al tuo turno lanci sei dadi e metti da parte almeno un dado che fa punti.',
      'Scegli: ti fermi e segni i punti del turno, o rilanci i dadi rimasti. Se un lancio non fa punti, perdi i punti del turno.',
      'Vince chi arriva per primo a 10 000 punti.',
    ],
    sezioni: [
      { titolo: 'I punti', punti: [
        'Ogni 1 vale 100. Ogni 5 vale 50.',
        'Tre dadi uguali nello stesso lancio valgono cento volte il numero: tre 4 valgono 400.',
        'Tre 1 valgono 1000.',
        'Gli altri dadi da soli non valgono niente.',
      ] },
      { titolo: 'Il turno', punti: [
        'Dopo ogni lancio devi mettere da parte almeno un dado a punti.',
        'I dadi messi da parte non si rilanciano.',
        'Mano piena: se tutti e sei i dadi hanno fatto punti, li rilanci tutti e sei e i punti del turno restano.',
        'I dadi fanno tris solo dentro lo stesso lancio.',
      ] },
      { titolo: 'Fine', punti: [
        'Vince chi si ferma con 10 000 punti o più.',
      ] },
    ],
    parole: [
      ['Tris', 'tre dadi uguali nello stesso lancio.'],
      ['Mano piena', 'tutti e sei i dadi a punti: si rilanciano tutti.'],
      ['Traguardo', 'i punti che servono per vincere.'],
    ],
    fonti: [{ nome: 'Wikipedia in inglese · Dice 10000', url: 'https://en.wikipedia.org/wiki/Dice_10000' }],
  },
  // Briscola chiamata: pagat (games/briscola-chiamata/rules.js dice che cosa è confermato e che cosa è una scelta nostra)
  'briscola-chiamata': {
    chiave: 'Chi ha la carta chiamata è il compagno, e non lo dice.',
    esempio: { riga: 'Re chiamato, briscola coppe: chi ha questa carta gioca con te.',
      carte: [{ chi: 'Carta chiamata', carte: ['C10'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Si gioca in 5, con 8 carte a testa. Non c’è mazzo.' },
      { ico: 'voce', testo: 'Asta: chiami un valore di carta più basso dell’ultimo, o passi.' },
      { ico: 'scopri', testo: 'Chi vince l’asta sceglie la briscola: la carta chiamata è di quel seme.' },
      { ico: 'persone', testo: 'Chi ha la carta chiamata è il compagno segreto.' },
      { ico: 'traguardo', testo: 'In due devono fare almeno 61 punti su 120.' },
    ],
    punti: [{ nome: 'Carte', voci: [
      { carte: ['B1'], nome: 'Asso', valore: '11' }, { carte: ['B3'], nome: 'Tre', valore: '10' }, { carte: ['B10'], nome: 'Re', valore: '4' },
      { carte: ['B9'], nome: 'Cavallo', valore: '3' }, { carte: ['B8'], nome: 'Fante', valore: '2' },
    ] }, { nome: 'Chiamata riuscita', voci: [
      { nome: 'Chi ha chiamato', valore: '+2' }, { nome: 'Il compagno', valore: '+1' }, { nome: 'Gli altri tre', valore: '−1 a testa' },
    ] }],
    puntiNota: 'Se la chiamata fallisce è il contrario: −2, −1 e +1 a testa.',
    passi: [
      'In 5, con 8 carte a testa. Nell’asta ognuno chiama un valore di carta più basso dell’ultimo, oppure passa.',
      'Chi vince l’asta sceglie la briscola. Chi ha la carta chiamata di quel seme è il suo compagno, ma non lo dice.',
      'Si gioca come a briscola, senza pescare. Chi ha chiamato e il compagno devono fare almeno 61 punti su 120.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Si gioca in 5, con il mazzo da 40 carte.',
        'Il mazziere dà 8 carte a testa. Non resta nessun mazzo.',
        'Le carte valgono come nella briscola: asso 11, tre 10, re 4, cavallo 3, fante 2.',
      ] },
      { titolo: 'L’asta', punti: [
        'Parla per primo chi sta dopo il mazziere, poi gli altri a turno.',
        'Chiami un valore di carta, oppure passi. Chi passa non parla più.',
        'Ogni chiamata deve essere più bassa dell’ultima: asso, tre, re, cavallo, fante, 7, 6, 5, 4, 2.',
        'Dopo il due si chiama ancora il due, promettendo più punti: 62, 63 e così via.',
        'L’asta finisce quando resta uno solo: è lui che ha chiamato.',
        'Se passano tutti, lo stesso mazziere ridà le carte.',
      ] },
      { titolo: 'Il compagno', punti: [
        'Chi ha chiamato sceglie il seme di briscola.',
        'La carta chiamata è quella del valore chiamato, in quel seme. Chi ce l’ha è il compagno.',
        'Il compagno non lo dice: si scopre quando gioca la carta chiamata.',
        'Puoi chiamare una carta che hai in mano: allora giochi da solo contro quattro.',
      ], esempio: {
        testo: 'Chiami il re e scegli coppe: chi ha il re di coppe gioca con te.',
        carte: [{ chi: 'Carta chiamata', carte: ['C10'] }],
      } },
      { titolo: 'Il gioco', punti: [
        'Esce per primo chi sta dopo il mazziere. Poi esce chi ha preso.',
        'Giochi la carta che vuoi: non devi rispondere al seme.',
        'Prende la briscola più alta. Senza briscole, la carta più alta del seme d’uscita.',
      ] },
      { titolo: 'I punti', punti: [
        'Chi ha chiamato e il compagno devono fare almeno **61 punti**, o quelli promessi.',
        'Chiamata riuscita: +2 a chi ha chiamato, +1 al compagno, −1 a ognuno degli altri. Fallita: il contrario.',
        'Da solo: +4 a chi ha chiamato e −1 a ognuno degli altri quattro. Fallita: il contrario.',
        'Con 71 punti promessi o più tutto vale doppio, da 81 triplo, da 91 quattro volte, da 101 cinque.',
        'Cappotto: se una parte fa tutte le prese, la smazzata vale doppio.',
      ] },
      { titolo: 'Fine', punti: [
        'In un giro ognuno fa il mazziere una volta: 5 smazzate.',
        'Finiti i giri vince chi ha più punti. Si può finire pari.',
      ] },
    ],
    parole: [
      ['Carta chiamata', 'la carta del valore chiamato, nel seme di briscola.'],
      ['Compagno', 'chi ha la carta chiamata: gioca con chi ha chiamato.'],
      ['Cappotto', 'una parte fa tutte e otto le prese.'],
    ],
    fonti: [PG('aceten/briscola_chiamata.html', 'Briscola chiamata'), WP('Varianti_della_briscola')],
  },
  // Solitario: il solitario a sette colonne (games/solitario/rules.js dice che cosa è stato riletto sulle fonti)
  solitario: {
    chiave: 'In una colonna vuota va solo un re.',
    esempio: { riga: 'Il 6 di cuori va sul 7 di picche.',
      carte: [{ chi: 'Sposti', carte: ['H6'] }, { chi: 'Sopra', carte: ['P7'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Sette colonne: in ognuna solo l’ultima carta è scoperta.' },
      { ico: 'carte', testo: 'Nelle colonne scendi di uno, alternando rosso e nero.' },
      { ico: 'mazzo', testo: 'Giri le carte del tallone e giochi quella sopra.' },
      { ico: 'prese', testo: 'Le basi salgono dall’asso al re, seme per seme.' },
      { ico: 'traguardo', testo: 'Riesce quando tutte le 52 carte sono sulle basi.' },
    ],
    passi: [
      'Sette colonne da 1 a 7 carte, l’ultima di ognuna scoperta. Le altre 24 carte sono il tallone.',
      'Sposti le carte scoperte: nelle colonne si scende di uno alternando rosso e nero. Dal tallone giri altre carte.',
      'Porti ogni seme sulla sua base, dall’asso al re. Il solitario riesce quando le basi hanno tutte le 52 carte.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Si gioca da soli, con un mazzo francese da 52 carte.',
        'Sette colonne: la prima ha 1 carta, la seconda 2, fino alla settima che ne ha 7.',
        'In ogni colonna solo l’ultima carta è scoperta.',
        'Le 24 carte rimaste sono il tallone, coperto.',
      ] },
      { titolo: 'Le colonne', punti: [
        'Su una carta scoperta va la carta che vale uno in meno, dell’altro colore: un 6 rosso su un 7 nero.',
        'Puoi spostare una fila di carte scoperte, tutta o solo la parte di sotto.',
        'Quando in cima a una colonna resta una carta coperta, si scopre.',
        'In una colonna vuota va solo un re, anche con la sua fila.',
      ], esempio: {
        testo: 'Il 6 di cuori va sul 7 di picche: uno in meno, rosso su nero.',
        carte: [{ chi: 'Sposti', carte: ['H6'] }, { chi: 'Sopra', carte: ['P7'] }],
      } },
      { titolo: 'Il tallone', punti: [
        'Giri una carta del tallone sul pozzo. Giochi solo la carta in cima al pozzo.',
        'Finito il tallone, rigiri il pozzo senza mescolare e ricominci.',
      ] },
      { titolo: 'Le basi', punti: [
        'Le basi sono quattro, una per seme. Cominciano dall’asso e salgono fino al re.',
        'La carta in cima a una base può tornare su una colonna.',
      ] },
      { titolo: 'Fine', punti: [
        'Il solitario riesce quando tutte le 52 carte sono sulle basi.',
        'Non tutte le partite riescono. Se non vedi più mosse, chiudi la partita.',
      ] },
    ],
    parole: [
      ['Tallone', 'le carte coperte da cui giri.'],
      ['Pozzo', 'le carte girate dal tallone, scoperte: giochi quella in cima.'],
      ['Base', 'la pila di un seme, dall’asso al re.'],
    ],
    fonti: [{ nome: 'Wikipedia in inglese · Klondike (solitaire)', url: 'https://en.wikipedia.org/wiki/Klondike_(solitaire)' }],
  },
});

export const guida = (id) => GUIDE[id] || null;
