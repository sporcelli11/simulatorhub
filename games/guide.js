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
const PRIMIERA = 'Primiera: conta la carta migliore di ogni seme. Il sette vale 21, il sei 18, l’asso 16, il cinque 15, il quattro 14, il tre 13, il due 12, le figure 10. Serve almeno una carta per seme.';

// i punti di fine smazzata della Scopa e dello Scopone, 1 ciascuno (games/scopa/rules.js)
const PUNTI_SCOPA = [{ nome: '1 punto ciascuno', voci: [
  { ico: 'carte', nome: 'Più carte', valore: '1' }, { carte: ['D2', 'D5', 'D9'], nome: 'Più denari', valore: '1' },
  { carte: ['D7'], nome: 'Settebello', valore: '1' }, { carte: ['D7', 'C7', 'S7', 'B7'], nome: 'Primiera', valore: '1' },
  { ico: 'scopa', nome: 'Ogni scopa', valore: '1' },
] }];

export const GUIDE = Object.freeze({
  briscola: {
    chiave: 'Rispondere al seme non è obbligatorio: ognuno gioca la carta che vuole.',
    esempio: { riga: 'La briscola è bastoni: il due batte l’asso di coppe.',
      carte: [{ chi: 'Briscola', carte: ['B5'] }, { chi: 'Anna', carte: ['C1'] }, { chi: 'Bruno', carte: ['B2'], segno: 'Prende' }] },
    breve: [
      { ico: 'mazziere', testo: 'Ognuno ha 3 carte. Sotto il mazzo c’è la briscola.' },
      { ico: 'carte', testo: 'A turno ognuno gioca la carta che vuole.' },
      { ico: 'prese', testo: 'Prende la briscola più alta. Senza briscole, la più alta del primo seme.' },
      { ico: 'mazzo', testo: 'Chi prende pesca e gioca per primo.' },
      { ico: 'traguardo', testo: 'Finite le carte, vince chi ha più punti.' },
    ],
    punti: [{ voci: [
      { carte: ['S1'], nome: 'Asso', valore: '11' }, { carte: ['S3'], nome: 'Tre', valore: '10' }, { carte: ['S10'], nome: 'Re', valore: '4' },
      { carte: ['S9'], nome: 'Cavallo', valore: '3' }, { carte: ['S8'], nome: 'Fante', valore: '2' }, { carte: ['S7', 'S4', 'S2'], nome: 'Le altre', valore: '0' },
    ] }],
    puntiNota: 'In tutto sono 120 punti.',
    passi: [
      'Ognuno ha 3 carte. La carta scoperta sotto il mazzo indica il seme di briscola.',
      'A turno ognuno gioca una carta. Prende la briscola più alta o, senza briscole, la carta più alta del primo seme.',
      'Chi prende pesca per primo e gioca per primo. Finite le carte, chi ha più punti vince la smazzata.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Si gioca con il mazzo da 40 carte.',
        'In 2 o in 3 ognuno gioca per sé, e in 3 si toglie un due dal mazzo. In 4 si gioca a coppie.',
        'Ognuno riceve 3 carte. La carta scoperta sotto il mazzo indica il seme di briscola: è l’ultima che si pesca.',
      ] },
      { titolo: 'Chi prende', punti: [
        'Rispondere al seme non è obbligatorio.',
        'Prende la **briscola** più alta.',
        'Se nessuno ha giocato briscola, prende la carta più alta del seme giocato per primo.',
        'Chi prende pesca per primo e gioca per primo nella presa successiva.',
      ], esempio: {
        testo: 'La briscola è bastoni. Anna gioca l’asso di coppe, Bruno il due di bastoni: prende Bruno, perché ha giocato briscola.',
        carte: [{ chi: 'Anna', carte: ['C1'] }, { chi: 'Bruno', carte: ['B2'] }],
      } },
      { titolo: 'In quattro', punti: [
        'Si gioca a coppie, con il compagno di fronte.',
        'Finito il mazzo, i compagni vedono le carte l’uno dell’altro.',
      ] },
      { titolo: 'Punti e fine', punti: [
        'L’asso vale 11, il tre 10, il re 4, il cavallo 3, il fante 2, le altre carte 0. In tutto sono 120 punti.',
        'Vince la smazzata chi ha più punti.',
        'In 2 e in 4 vince chi fa più di 60 punti: in 4 conta la coppia. Se finisce 60 a 60, non vince nessuno.',
        'In 3 vince chi fa più punti, anche meno di 61. Se i primi sono a pari punti, rigiocano tutti e tre.',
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
    chiave: 'Se si può prendere, si deve prendere. Se in tavola c’è la carta uguale a quella giocata, si prende quella.',
    esempio: { riga: 'Prendi il re, non il 6 e il 4.', presi: ['C10'],
      carte: [{ chi: 'Giochi', carte: ['B10'] }, { chi: 'In tavola', carte: ['C10', 'C6', 'S4'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Si danno 3 carte a testa e 4 scoperte in tavola.' },
      { ico: 'carte', testo: 'A turno si gioca una carta.' },
      { ico: 'prese', testo: 'Si prende la carta uguale, o più carte che fanno la somma.' },
      { ico: 'scopa', testo: 'Chi svuota la tavola fa scopa: 1 punto.' },
      { ico: 'traguardo', testo: 'Finito il mazzo si contano i punti. Vince chi arriva a 11.' },
    ],
    punti: PUNTI_SCOPA,
    passi: [
      'Si danno 3 carte a testa e 4 scoperte in tavola. Finite le carte in mano, se ne danno altre 3.',
      'Si gioca una carta e si prende quella uguale, oppure più carte che sommate fanno il suo valore. Chi svuota la tavola fa scopa.',
      'Finito il mazzo si contano carte, denari, settebello, primiera e scope. Vince chi arriva a 11.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Si usa il mazzo da 40 carte. In 2 o in 3 ognuno gioca per sé, in 4 si gioca a coppie.',
        'Ognuno riceve 3 carte e 4 vanno scoperte in tavola.',
        'Quando tutti hanno finito le carte in mano, se ne danno altre 3 a testa.',
        'Se all’inizio in tavola ci sono 3 o 4 re, si ridanno le carte.',
      ] },
      { titolo: 'Come si prende', punti: [
        'Si prende la carta uguale a quella giocata, oppure più carte che sommate fanno il suo valore.',
        'Se si può prendere, si deve prendere.',
        'Se in tavola c’è la carta uguale, si prende quella e non la somma.',
        'Se ci sono somme diverse, si sceglie quale prendere.',
      ], esempio: {
        testo: 'Giochi un re, che vale 10. In tavola ci sono un 6 e un 4: li prendi tutti e due, perché 6 + 4 fa 10. Se ci fosse anche un re, dovresti prendere il re.',
        carte: [{ chi: 'Giochi', carte: ['B10'] }, { chi: 'In tavola', carte: ['C6', 'S4'] }],
      } },
      { titolo: 'Scopa', punti: [
        'Chi prende tutte le carte in tavola fa **scopa**: vale 1 punto.',
        'Con l’ultima carta della smazzata non si fa scopa.',
        'Alla fine, le carte rimaste in tavola vanno a chi ha preso per ultimo.',
      ] },
      { titolo: 'Punti e fine', punti: [
        'A fine smazzata valgono 1 punto ciascuno: avere più carte, avere più denari, il settebello e la primiera. In caso di parità il punto non va a nessuno.',
        'Ogni scopa vale 1 punto in più.',
        PRIMIERA,
        'Vince chi arriva a 11 con più punti degli altri. In caso di parità si gioca un’altra smazzata.',
      ] },
    ],
    carte: 'Per prendere, le carte dall’asso (1) al 7 valgono il loro numero, il fante 8, il cavallo 9, il re 10.',
    parole: [
      ['Settebello', 'il sette di denari: vale 1 punto da solo.'],
      ['Primiera', 'il punto di chi ha le carte migliori, una per seme; contano soprattutto i sette.'],
      ['Scopa', 'prendere tutte le carte in tavola.'],
      ['Re bello, napola', 'punti aggiuntivi che si possono attivare prima di cominciare la partita.'],
    ],
    fonti: [PG('fishing/scopa.html', 'Scopa'), WP('Scopa_(gioco)', 'Scopa')],
  },

  burraco: {
    chiave: 'Per chiudere servono il pozzetto e almeno un burraco, cioè un gioco di almeno 7 carte.',
    esempio: { riga: '7 carte in fila senza matte fanno un burraco pulito: 200 punti.',
      carte: [{ chi: 'Burraco', carte: ['H4', 'H5', 'H6', 'H7', 'H8', 'H9', 'H10'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Ognuno ha 11 carte. Da parte ci sono 2 pozzetti da 11.' },
      { ico: 'mazzo', testo: 'Si pesca dal mazzo, o si prendono tutti gli scarti.' },
      { ico: 'cala', testo: 'Chi vuole cala giochi o attacca carte.' },
      { ico: 'scarta', testo: 'Si scarta una carta.' },
      { ico: 'pozzetto', testo: 'Chi finisce le carte prende il pozzetto e continua.' },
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
      'Si gioca con 2 mazzi francesi e 4 jolly. Ognuno ha 11 carte e da parte ci sono 2 pozzetti da 11.',
      'Al suo turno ogni giocatore pesca dal mazzo o prende tutti gli scarti. Poi cala o attacca, se vuole, e scarta una carta.',
      'Chi finisce le carte prende il pozzetto e continua. Per chiudere servono il pozzetto e almeno un burraco. Si gioca fino a 1005.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Si gioca in 2, oppure in 4 a coppie.',
        'Le carte sono 108: 2 mazzi francesi e 4 jolly.',
        'Ognuno riceve 11 carte. Da parte ci sono 2 pozzetti da 11 carte.',
      ] },
      { titolo: 'Il turno', passi: [
        'Si pesca una carta dal mazzo, oppure si prendono tutti gli scarti.',
        'Chi vuole cala nuovi giochi o attacca carte ai giochi suoi o della sua coppia.',
        'Si scarta una carta.',
      ] },
      { titolo: 'I giochi', punti: [
        'La scala è fatta di almeno 3 carte dello stesso seme, in fila.',
        'Il tris è fatto di 3 o più carte dello stesso valore.',
        'I jolly e i due fanno da **matta**: al massimo una per gioco.',
      ], esempio: {
        testo: 'Una scala di cuori con il jolly al posto del sette va bene: c’è una sola matta.',
        carte: [{ chi: 'Scala', carte: ['H5', 'H6', 'J1', 'H8'] }],
      } },
      { titolo: 'Pozzetto e chiusura', punti: [
        'Chi finisce le carte prende il pozzetto e continua. In 4 c’è un pozzetto per coppia.',
        'Un gioco di 7 carte o più è un burraco.',
        'Per chiudere servono il pozzetto e almeno un burraco.',
        'Si chiude scartando l’ultima carta, che non può essere una matta.',
      ] },
      { titolo: 'Punti e fine', punti: [
        'Il burraco pulito (senza matte) vale 200 punti.',
        'Il burraco semipulito (con la matta, ma con almeno 7 carte di fila senza matta) vale 150.',
        'Il burraco sporco (con la matta) vale 100.',
        'La chiusura vale 100.',
        'Si contano le carte calate e i premi, meno le carte rimaste in mano.',
        'Chi non ha preso il pozzetto perde 100 punti.',
        'Vince chi arriva a 1005.',
      ] },
    ],
    carte: 'Il jolly vale 30, il due 20, l’asso 15, le carte dal re all’otto 10 e dal sette al tre 5.',
    parole: [
      ['Pozzetto', 'le 11 carte messe da parte, che prende chi finisce quelle in mano.'],
      ['Matta', 'jolly o due, che prende il posto di un’altra carta.'],
      ['Burraco', 'un gioco di almeno 7 carte.'],
      ['Mazzo', 'le carte coperte da cui si pesca.'],
    ],
    fonti: [{ nome: 'Codice di gara F.I.Bur. 2019 (art. 13 e 18)', url: 'https://www.burraconetwork.com/file/fibur/upload_documenti/MVA4bGMxdFhcPjpcYHVHOzcoRV4I.pdf' },
      PG('rummy/burraco.html', 'Burraco'), WP('Burraco')],
  },

  'scala-40': {
    chiave: 'La prima volta che si cala si deve aprire, con giochi che valgono almeno 40 punti.',
    esempio: { riga: '30 + 18 fa 48: puoi aprire.',
      carte: [{ chi: 'Tris', carte: ['P13', 'H13', 'F13'] }, { chi: 'Scala', carte: ['Q5', 'Q6', 'Q7'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Ognuno ha 13 carte.' },
      { ico: 'mazzo', testo: 'Si pesca una carta dal tallone.' },
      { ico: 'cala', testo: 'Si calano giochi o si attaccano carte. La prima volta si deve aprire.' },
      { ico: 'scarta', testo: 'Si scarta una carta.' },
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
      'Si gioca con 2 mazzi francesi e 4 jolly. Ognuno ha 13 carte.',
      'Al suo turno ogni giocatore pesca dal tallone, cala o attacca, poi scarta. La prima volta deve aprire con almeno 40 punti. Dopo può attaccare ai giochi di tutti.',
      'Chi scarta l’ultima carta chiude e gli altri contano le carte che hanno in mano. Chi arriva a 101 punti è fuori: vince l’ultimo rimasto.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Possono giocare da 2 a 6 persone, ognuno per sé.',
        'Si gioca con 108 carte: 2 mazzi francesi e 4 jolly. Ognuno riceve 13 carte.',
      ] },
      { titolo: 'Il turno', passi: [
        'Si pesca dal tallone. Chi ha già aperto può prendere invece la carta in cima al pozzo, ma deve usarla subito.',
        'Si calano giochi o si attaccano carte.',
        'Si scarta una carta.',
      ] },
      { titolo: 'I giochi', punti: [
        'Scala: almeno 3 carte dello stesso seme, in fila.',
        'Tris o poker: 3 o 4 carte dello stesso valore e di semi diversi.',
        'Ogni gioco può avere al massimo un jolly.',
      ] },
      { titolo: 'Aprire', punti: [
        'La prima volta si devono calare giochi che valgono almeno **40 punti**.',
        'Dopo si possono attaccare carte ai giochi di tutti.',
        'Dopo si può anche prendere un jolly in tavola mettendo al suo posto la carta vera: il jolly va usato subito.',
        'Di solito servono 40 punti anche a chi cala tutto in un turno e chiude senza aver aperto prima (chiusura in mano).',
      ], esempio: {
        testo: 'Tre re (30) e una scala 5, 6, 7 (18) fanno 48: puoi aprire.',
        carte: [{ chi: 'Tris', carte: ['P13', 'H13', 'F13'] }, { chi: 'Scala', carte: ['Q5', 'Q6', 'Q7'] }],
      } },
      { titolo: 'Scarto e chiusura', punti: [
        'Non si può scartare una carta che si attacca a un gioco in tavola, tranne quando si chiude. In 2, dopo aver aperto, si può.',
        'Chi scarta l’ultima carta chiude, ma non al primo giro.',
      ] },
      { titolo: 'Punti e fine', punti: [
        'A fine mano gli altri contano le carte che hanno in mano: il jolly vale 25, l’asso 11, le figure 10, le altre il loro numero.',
        'Chi arriva a 101 di solito è fuori. Vince l’ultimo rimasto.',
        'Finito il tallone, il pozzo si rimescola. Se succede due volte di fila e nessuno cala o attacca, alla terza la mano finisce: ognuno conta le carte in mano.',
      ] },
    ],
    carte: 'Per aprire, le figure valgono 10, l’asso 1 o 11, le altre carte il loro numero. Il jolly vale la carta che sostituisce.',
    parole: [
      ['Aprire', 'calare per la prima volta giochi da almeno 40 punti.'],
      ['Attaccare', 'aggiungere carte a un gioco già calato.'],
      ['Pozzo', 'la pila degli scarti. Si prende solo la carta in cima, dopo aver aperto.'],
      ['Tallone', 'le carte coperte da cui si pesca.'],
    ],
    fonti: [{ nome: 'F.I.S.C.A. · regolamento della Scala 40', url: 'https://www.fisca.it/regolamento_scala.html' }, PG('rummy/scala40.html', 'Scala 40'), WP('Scala_40')],
  },

  // Ramino: non ha un regolamento ufficiale. Base e varianti da fonti accertate (docs/gaming-hub/ricerca/
  // regole-da-fonti-accertate.md §1, games/ramino/rules.js): qui si citano solo le fonti non commerciali.
  ramino: {
    chiave: 'Non c’è un minimo di punti: si cala e si attacca ai giochi di tutti fin dal primo turno.',
    esempio: { riga: 'Un tris di sette vale 21 punti: si cala lo stesso.',
      carte: [{ chi: 'Tris', carte: ['F7', 'Q7', 'H7'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Ognuno ha 10 carte.' },
      { ico: 'mazzo', testo: 'Si pesca dal tallone o si prende l’ultima carta del pozzo.' },
      { ico: 'cala', testo: 'Si calano scale e tris e si attaccano carte ai giochi di tutti.' },
      { ico: 'scarta', testo: 'Si scarta una carta.' },
      { ico: 'traguardo', testo: 'Chi scarta l’ultima carta chiude.' },
    ],
    punti: [{ nome: 'Carte rimaste in mano', voci: [
      { carte: ['J1'], nome: 'Jolly', valore: '25' }, { carte: ['P1'], nome: 'Asso', valore: '11' },
      { carte: ['P13', 'P12', 'P11'], nome: 'Figure', valore: '10' }, { carte: ['P9', 'P6', 'P3'], nome: 'Le altre', valore: 'il numero' },
    ] }],
    puntiNota: 'Chi chiude prende 0. Chi arriva a 101 di solito esce: vince l’ultimo rimasto.',
    passi: [
      'Si gioca con 2 mazzi francesi e 4 jolly. Ognuno ha 10 carte.',
      'Al suo turno ogni giocatore pesca dal tallone o prende l’ultima carta del pozzo, cala scale e tris o attacca carte ai giochi di tutti, poi scarta.',
      'Chi scarta l’ultima carta chiude e gli altri contano le carte che hanno in mano. Chi arriva a 101 punti esce: vince l’ultimo rimasto.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Possono giocare da 2 a 6 persone, ognuno per sé.',
        'Si gioca con 108 carte: 2 mazzi francesi e 4 jolly. Ognuno riceve 10 carte.',
        'Si scopre una carta, che apre il pozzo. Le altre carte coperte sono il tallone.',
      ] },
      { titolo: 'Il turno', passi: [
        'Si pesca la prima carta del tallone, oppure si prende l’ultima carta del pozzo.',
        'Si calano giochi o si attaccano carte, se si vuole.',
        'Si scarta una carta. La carta presa dal pozzo non si scarta nello stesso turno.',
      ] },
      { titolo: 'I giochi', punti: [
        'Scala: almeno 3 carte dello stesso seme, in fila. L’asso va prima del 2 o dopo il re, mai in mezzo.',
        'Tris: 3 o 4 carte dello stesso valore e di semi diversi.',
        'Di solito non serve un minimo di punti: si cala anche al primo turno.',
        'Si attaccano carte anche ai giochi degli altri giocatori.',
      ] },
      { titolo: 'Il jolly', punti: [
        'Ogni gioco può avere al massimo un jolly. Chi lo cala dice quale carta sostituisce.',
        'Chi ha la carta vera può prendere il jolly da un gioco in tavola, ma deve calarlo subito, nello stesso turno.',
        'In un tris di 3 carte con il jolly di solito servono le due carte che mancano: il tris diventa di 4 carte.',
      ], esempio: {
        testo: 'In tavola c’è un tris di sette con il jolly. Metti il sette di fiori e il sette di picche e prendi il jolly.',
        carte: [{ chi: 'In tavola', carte: ['H7', 'Q7', 'J1'] }, { chi: 'Tu', carte: ['F7', 'P7'] }],
      } },
      { titolo: 'Chiusura', punti: [
        'Di solito si chiude scartando l’ultima carta.',
        'Chi chiude calando tutte le carte in un turno solo, senza aver calato prima, fa ramino in mano: di solito gli altri contano doppio.',
        'Il ramino in mano di solito si può fare anche al primo giro.',
      ] },
      { titolo: 'Punti e fine', punti: [
        'A fine mano gli altri contano le carte che hanno in mano: il jolly vale 25, l’asso 11, le figure 10, le altre il loro numero. Chi chiude prende 0.',
        'Chi arriva a 101 punti di solito esce. Vince l’ultimo rimasto.',
        'Finito il tallone, gli scarti si rimescolano, tranne l’ultimo.',
        'Se succede due volte di fila e nessuno cala o attacca, alla terza la mano finisce: ognuno conta le carte in mano.',
      ] },
    ],
    parole: [
      ['Attaccare', 'aggiungere carte a un gioco già calato, anche di un altro giocatore.'],
      ['Pozzo', 'la pila degli scarti. Si prende solo la carta in cima.'],
      ['Tallone', 'le carte coperte da cui si pesca.'],
      ['Ramino in mano', 'chiudere calando tutte le carte in un turno solo, senza aver calato prima.'],
    ],
    fonti: [WP('Ramino'), { nome: 'Treccani · Ramino', url: 'https://www.treccani.it/enciclopedia/ramino/' }, PG('rummy/rummy.html', 'Rummy')],
  },

  tressette: {
    chiave: 'Si deve rispondere al seme. Chi non ce l’ha gioca la carta che vuole, ma non prende.',
    esempio: { riga: 'Non hai spade: il tre di coppe non prende.',
      carte: [{ chi: 'Anna', carte: ['S5'] }, { chi: 'Tu', carte: ['C3'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Ognuno ha 10 carte. Non c’è briscola.' },
      { ico: 'carte', testo: 'Chi ha il seme deve rispondere.' },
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
      'Ognuno ha 10 carte. Non c’è briscola: prende la carta più alta del seme giocato per primo.',
      'Si deve rispondere al seme. Chi non ce l’ha gioca la carta che vuole, ma non prende. In 2 si pesca dal monte dopo ogni presa.',
      'Contano assi, tre, due, figure e l’ultima presa, più le accuse. Vince chi arriva a 31.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Si usa il mazzo da 40 carte.',
        'In 4 si gioca a coppie fisse, con 10 carte a testa.',
        'In 2 ognuno ha 10 carte e c’è un monte: dopo ogni presa si pesca.',
        'Comincia chi viene dopo il mazziere.',
      ] },
      { titolo: 'Chi prende', punti: [
        'Non c’è briscola.',
        'Prende la carta più alta del seme giocato per primo.',
        'Chi ha il seme deve rispondere.',
        'Chi non ce l’ha gioca la carta che vuole, ma non prende.',
      ], esempio: {
        testo: 'Anna gioca il 5 di spade. Tu non hai spade e giochi il tre di coppe: non prendi, anche se il tre è la carta più forte.',
        carte: [{ chi: 'Anna', carte: ['S5'] }, { chi: 'Tu', carte: ['C3'] }],
      } },
      { titolo: 'Le accuse', punti: [
        'Danno punti in più. Si fanno al proprio turno, prima di giocare la carta.',
        'In 4 si fanno solo alla prima presa.',
        'In 2 si fanno alla prima presa. Poi, dopo ogni pesca, valgono solo le accuse con la carta appena pescata.',
        'Tre assi, tre due o tre tre valgono 3 punti. Tutti e quattro valgono 4 punti.',
        'La napoletana (asso, due e tre dello stesso seme) vale 3 punti.',
        'Di solito il tavolo le segna in automatico.',
      ] },
      { titolo: 'In quattro', punti: [
        'Si gioca a coppie fisse.',
        'Chi gioca per primo in una presa può fare un segnale al compagno: busso, striscio o volo.',
      ] },
      { titolo: 'Punti e fine', punti: [
        'L’asso vale 1 punto. Tre, due, re, cavallo e fante valgono un terzo di punto ciascuno.',
        'L’ultima presa vale 1 punto.',
        'In una smazzata ci sono 11 punti: i terzi che avanzano non si contano. Con 5 punti e 2/3 se ne contano 5.',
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
    chiave: 'Se si può prendere, si deve prendere. Le prese restano coperte: conta la memoria.',
    esempio: { riga: 'Prendi il cavallo, non il 5 e il 4.', presi: ['C9'],
      carte: [{ chi: 'Giochi', carte: ['D9'] }, { chi: 'In tavola', carte: ['S5', 'B4', 'C9'] }] },
    breve: [
      { ico: 'persone', testo: 'Si gioca in 4, a coppie: il compagno è di fronte.' },
      { ico: 'mazziere', testo: 'Di solito si danno 10 carte a testa e la tavola resta vuota.' },
      { ico: 'prese', testo: 'Si prende la carta uguale. Se non c’è, si prende la somma.' },
      { ico: 'scopa', testo: 'Chi svuota la tavola fa scopa: 1 punto.' },
      { ico: 'traguardo', testo: 'Si contano i punti: vince la coppia che arriva a 11.' },
    ],
    punti: PUNTI_SCOPA,
    passi: [
      'Si gioca in 4, in due coppie, con il compagno di fronte. Ognuno riceve subito 10 carte e la tavola è vuota.',
      'Si prende come nella Scopa: la carta uguale o la somma. Se si può prendere, si deve farlo. Non si pesca.',
      'A fine smazzata contano carte, denari, settebello, primiera e scope. Vince la prima coppia che arriva a 11.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Si gioca in 4 a coppie fisse, con il compagno di fronte.',
        'Di solito ognuno riceve 10 carte e la tavola resta vuota (scopone scientifico).',
        'Prima di cominciare si può scegliere di dare 9 carte a testa e di metterne 4 in tavola.',
        'Non si pesca: si gioca con le carte ricevute all’inizio.',
      ] },
      { titolo: 'Come si prende', punti: [
        'Si prende la carta uguale. Se non c’è, si prendono più carte che sommate fanno il valore di quella giocata.',
        'La carta uguale ha la precedenza sulla somma.',
        'Se si può prendere, si deve prendere.',
        'Le prese restano coperte: conta la memoria.',
      ], esempio: {
        testo: 'Giochi un cavallo, che vale 9. In tavola ci sono un 5, un 4 e un altro cavallo: devi prendere il cavallo, non il 5 e il 4.',
        carte: [{ chi: 'Giochi', carte: ['D9'] }, { chi: 'In tavola', carte: ['S5', 'B4', 'C9'] }],
      } },
      { titolo: 'Scopa', punti: [
        'Chi svuota la tavola fa **scopa**: 1 punto.',
        'Con l’ultima carta non si fa scopa.',
        'Le carte rimaste in tavola vanno a chi ha preso per ultimo.',
      ] },
      { titolo: 'Punti e fine', punti: [
        'A fine smazzata si contano carte, denari, settebello, primiera e scope, come nella Scopa.',
        PRIMIERA,
        'Vince la coppia che arriva a 11 con più punti. In caso di parità si gioca un’altra smazzata.',
      ] },
    ],
    carte: 'Per prendere, le carte dall’asso (1) al 7 valgono il loro numero, il fante 8, il cavallo 9, il re 10.',
    parole: [
      ['Scopone scientifico', '10 carte a testa e la tavola vuota.'],
      ['Settebello', 'il sette di denari.'],
      ['Re bello, napola, napoleone', 'punti aggiuntivi che si possono attivare prima di cominciare la partita.'],
    ],
    fonti: [PG('fishing/scopone.html', 'Scopone'), WP('Scopone')],
  },

  rubamazzo: {
    chiave: 'Qui si prende solo la carta uguale, non la somma. Se si può prendere dalla tavola, si deve fare una presa.',
    esempio: { riga: 'Prendi il 5. Il 2 e il 3 restano.', presi: ['C5'],
      carte: [{ chi: 'Giochi', carte: ['D5'] }, { chi: 'In tavola', carte: ['C5', 'B2', 'S3'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Si danno 3 carte a testa e 4 scoperte in tavola.' },
      { ico: 'carte', testo: 'Si gioca una carta e si prende dalla tavola quella uguale.' },
      { ico: 'prese', testo: 'Oppure si ruba un mazzetto, se in cima c’è una carta uguale.' },
      { ico: 'mazzo', testo: 'Finite le carte in mano, se ne danno altre 3.' },
      { ico: 'traguardo', testo: 'Alla fine vince chi ha più carte.' },
    ],
    passi: [
      'Si danno 3 carte a testa e 4 scoperte in tavola. Finite le carte in mano, se ne danno altre 3.',
      'Si gioca una carta e si prende dalla tavola quella uguale. Oppure si ruba il mazzetto di un avversario, se in cima c’è una carta uguale.',
      'Finite le carte, quelle rimaste in tavola vanno a chi ha preso per ultimo. Vince chi ha più carte.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Possono giocare da 2 a 4 persone, ognuno per sé. Si usa il mazzo da 40 carte.',
        'Ognuno riceve 3 carte e 4 vanno scoperte in tavola.',
        'Quando tutti hanno finito le carte in mano, se ne danno altre 3 a testa.',
      ] },
      { titolo: 'Come si prende', punti: [
        'Si prende dalla tavola una carta uguale a quella giocata. Di solito non si può prendere la somma.',
        'Se si può prendere dalla tavola, si deve fare una presa: dalla tavola oppure rubando un mazzetto.',
        'Le carte prese formano il mazzetto del giocatore, con la carta giocata scoperta in cima.',
        'Di ogni mazzetto si vede solo la carta in cima.',
      ], esempio: {
        testo: 'Giochi un 5. In tavola c’è un 5: lo prendi. Il 2 e il 3 restano, anche se insieme fanno 5.',
        carte: [{ chi: 'Giochi', carte: ['D5'] }, { chi: 'In tavola', carte: ['C5', 'B2', 'S3'] }],
      } },
      { titolo: 'Rubare', punti: [
        'Chi gioca una carta uguale a quella in cima al mazzetto di un avversario può rubargli tutto il mazzetto.',
        'Rubare non è mai obbligatorio. Chi non può prendere niente dalla tavola può lasciarci la carta che vuole.',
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
      ['Rubare', 'prendere tutto il mazzetto di un avversario con una carta uguale a quella in cima.'],
    ],
    fonti: [PG('fishing/bundle.html', 'Stealing Bundles (Rubamazzo)'), WP('Rubamazzetto')],
  },

  tombola: {
    chiave: 'Ambo, terno, quaterna e cinquina valgono solo con i numeri sulla stessa riga.',
    esempio: { riga: 'Due numeri usciti sulla stessa riga: ambo.',
      carte: [{ chi: 'Una riga della cartella', segni: [{ t: '7', on: true }, '23', { t: '61', on: true }, '70', '88'] }] },
    breve: [
      { ico: 'telefono', testo: 'Ognuno ha le cartelle sul telefono: di solito 2.' },
      { ico: 'corona', testo: 'I numeri da 1 a 90 escono da soli, uno alla volta.' },
      { ico: 'spunta', testo: 'I numeri usciti si segnano con il dito.' },
      { ico: 'punti', testo: 'Ogni premio va al primo che lo completa.' },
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
      'Ognuno ha le sue cartelle sul telefono: di solito 2. I numeri da 1 a 90 escono da soli, uno alla volta.',
      'Ognuno tocca i suoi numeri per segnarli. Se qualcuno ne dimentica uno, il numero si segna da solo.',
      'I premi vanno in ordine: ambo, terno, quaterna e cinquina sulla stessa riga, poi tombola con tutta la cartella. Ogni premio va al primo che lo completa.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Possono giocare da 2 a 30 persone.',
        'Di solito ognuno ha 2 cartelle. Ogni cartella ha 15 numeri su 3 righe, 5 per riga.',
        'I numeri li estrae il tavolo, così giocano tutti.',
      ] },
      { titolo: 'L’estrazione', punti: [
        'I numeri da 1 a 90 escono da soli, uno alla volta.',
        'Il capotavola sceglie ogni quanti secondi esce un numero e può mettere in pausa l’estrazione.',
        'Sulle cartelle si segnano con il dito. Chi ne dimentica uno non perde niente: il numero si segna da solo.',
        'Il tabellone serve solo a vedere i numeri usciti: non gioca.',
      ] },
      { titolo: 'I premi', passi: [
        'Ambo: 2 numeri sulla stessa riga.',
        'Terno: 3 numeri sulla stessa riga.',
        'Quaterna: 4 numeri sulla stessa riga.',
        'Cinquina: 5 numeri sulla stessa riga.',
        'Tombola: tutti i 15 numeri della cartella.',
      ], punti: [
        'Ogni premio va al primo che lo completa.',
        'Se più persone lo ottengono con lo stesso numero, il premio si divide.',
        'Chi fa ambo su una riga non può fare il terno su quella riga, ma può fare la quaterna.',
        'Lo stesso vale tra terno e quaterna e tra quaterna e cinquina.',
        'Prima della partita si può scegliere di fare tutti i premi sulla stessa riga.',
        'Quando un premio è in palio, chi ha già i numeri giusti su una riga lo ottiene subito.',
        'I premi sono simbolici e non hanno valore.',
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
      { ico: 'mazziere', testo: 'Ognuno ha 3 carte e 3 vite.' },
      { ico: 'mazzo', testo: 'A turno si pesca dal mazzo o dal pozzo, poi si scarta.' },
      { ico: 'voce', testo: 'Invece di pescare si può bussare: comincia l’ultimo giro.' },
      { ico: 'vita', testo: 'Chi ha meno punti perde una vita.' },
      { ico: 'traguardo', testo: 'Chi resta senza vite esce. Vince l’ultimo rimasto.' },
    ],
    puntiTitolo: 'Le carte',
    punti: [{ nome: 'Si sommano solo le carte dello stesso seme', voci: [
      { carte: ['C1'], nome: 'Asso', valore: '11' }, { carte: ['C10', 'C9', 'C8'], nome: 'Figure', valore: '10' },
      { carte: ['C7', 'C4', 'C2'], nome: 'Dal 7 al 2', valore: 'il numero' },
    ] }],
    puntiNota: 'Chi ha 31 mostra le carte: tutti gli altri perdono una vita.',
    passi: [
      'Ognuno ha 3 carte. I punti sono la somma delle carte di un solo seme: l’asso vale 11, le figure 10.',
      'A turno si prende una carta, dal mazzo o dal pozzo, e se ne scarta una. Chi ha 31 mostra le carte: gli altri perdono una vita.',
      'Invece di pescare si può bussare: comincia l’ultimo giro, poi chi ha meno punti perde una vita. Vince l’ultimo rimasto.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Possono giocare da 2 a 8 persone, con il mazzo da 40 carte.',
        'Ognuno ha 3 vite e riceve 3 carte coperte.',
        'Il mazzo va al centro. Accanto si scopre una carta: è il pozzo.',
      ] },
      { titolo: 'Il turno', punti: [
        'Si prende la carta in cima al mazzo o quella in cima al pozzo, poi si scarta una carta sul pozzo.',
        'La carta presa dal pozzo non si scarta nello stesso turno.',
        'Chi dopo lo scarto ha 31 mostra le carte e la mano finisce: tutti gli altri perdono una vita.',
        'Chi riceve 31 dal mazziere lo mostra subito.',
      ], esempio: {
        testo: 'Asso, re e fante di coppe fanno 31. Asso di denari, asso di bastoni e re di spade fanno solo 11.',
        carte: [{ chi: '31', carte: ['C1', 'C10', 'C8'] }, { chi: '11', carte: ['D1', 'B1', 'S10'] }],
      } },
      { titolo: 'Bussare', punti: [
        'Invece di pescare si può bussare: chi bussa tiene le carte che ha.',
        'Di solito al primo giro non si bussa.',
        'Gli altri giocano ancora un turno a testa, poi si scoprono le carte.',
        'Chi ha meno punti perde una vita. Se sono più d’uno, la perdono tutti.',
        'Se tra i giocatori con meno punti c’è chi ha bussato, di solito perde la vita solo lui.',
        'Se nell’ultimo giro un altro fa 31, di solito chi ha bussato non perde la vita.',
      ] },
      { titolo: 'Mazzo finito', punti: [
        'Si può prendere dal pozzo, bussare o mettere le carte in tavola.',
        'Con le carte in tavola la mano finisce: chi ha meno punti perde una vita.',
        'Dopo una bussata si prende dal pozzo oppure si passa: l’ultimo turno tocca comunque a tutti.',
      ] },
      { titolo: 'Vite e fine', punti: [
        'Chi resta senza vite esce. Vince l’ultimo rimasto.',
        'Se tutti i giocatori rimasti stanno per perdere insieme l’ultima vita, si rigioca la mano.',
        'Le vite sono segnalini senza valore.',
      ] },
    ],
    carte: 'L’asso vale 11, re, cavallo e fante 10, le carte dal 7 al 2 il loro numero. Si sommano solo le carte dello stesso seme.',
    parole: [
      ['Bussare', 'chiudere il giro invece di pescare: gli altri giocano ancora una volta.'],
      ['Pozzo', 'le carte scartate, scoperte: si può prendere solo quella in cima.'],
      ['Mazziere', 'chi dà le carte. Comincia chi viene dopo di lui.'],
    ],
    fonti: [WP('Trentuno_(gioco)', 'Trentuno'), PG('draw/scat.html', 'Thirty-One (Scat)')],
  },
  cavadduzzu: {
    chiave: 'Conta solo il seme della carta scoperta, non il numero: ogni carta fa avanzare di una stazione il cavallo del suo seme.',
    esempio: { riga: 'Esce il 5 di coppe: avanza il cavallo di coppe.', carte: [{ chi: 'Carta scoperta', carte: ['C5'] }] },
    breve: [
      { ico: 'telefono', testo: 'Ognuno sceglie un cavallo dal telefono.' },
      { ico: 'mazzo', testo: 'Le carte escono da sole, una ogni 3 secondi.' },
      { ico: 'giro', testo: 'Il cavallo del seme uscito avanza di una stazione.' },
      { ico: 'traguardo', testo: 'Vince chi ha scelto il cavallo che arriva per primo.' },
    ],
    passi: [
      'Si tolgono dal mazzo i quattro cavalli. Ognuno sceglie il suo, e anche più persone possono scegliere lo stesso.',
      'Le carte escono da sole, una alla volta. Il cavallo del seme uscito avanza di una stazione.',
      'Vince chi ha scelto il cavallo che arriva per primo in fondo alle sette stazioni.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Possono giocare da 2 a 20 persone.',
        'Si tolgono i quattro cavalli dal mazzo: uno di denari, uno di coppe, uno di spade e uno di bastoni.',
        'Si mescolano le altre carte e se ne mettono sette coperte in fila: sono le stazioni.',
      ] },
      { titolo: 'La corsa', punti: [
        'Prima di partire ognuno sceglie il suo cavallo. Chi non sceglie entro 3 minuti ne riceve uno a caso.',
        'Il tavolo scopre una carta ogni 3 secondi. Conta solo il seme: il cavallo di quel seme avanza di una stazione.',
        'Durante la corsa si tifa con il pulsante «Curri!». Il tifo accende la folla dietro al cavallo, ma non lo fa correre: decidono solo le carte.',
      ] },
      { titolo: 'Fine', punti: [
        'Vince chi ha scelto il cavallo che arriva per primo all’ultima stazione.',
        'Se più persone hanno scelto quel cavallo, vincono insieme. Se nessuno l’ha scelto, non vince nessuno.',
      ] },
      { titolo: 'Il palio', punti: [
        'Se si sceglie il palio, si fanno 3 corse di fila. Prima di ogni corsa ognuno sceglie di nuovo un cavallo e il mazzo si rimescola.',
        'Chi ha scelto il cavallo che arriva primo prende 3 punti, chi ha il secondo ne prende 2 e chi ha il terzo ne prende 1.',
        'Due cavalli sulla stessa stazione danno gli stessi punti.',
        'Alla fine vince chi ha più punti.',
        'Più corse di fila si fanno nella corsa dei cavalli napoletana. Questi punti, invece, sono una regola di Desco.',
      ] },
      { titolo: 'Le stazioni girate', punti: [
        'Quando tutti e quattro i cavalli hanno raggiunto una stazione, la sua carta si gira e il cavallo di quel seme torna indietro di una stazione.',
        'È una regola della corsa dei cavalli internazionale. In Sicilia le stazioni restano coperte: per questo la regola è disattivata e si può attivare prima di giocare.',
      ] },
    ],
    parole: [
      ['Stazioni', 'le sette carte coperte che segnano il percorso dei cavalli.'],
      ['Cavadduzzu', 'cavallino, in siciliano.'],
    ],
    fonti: [{ nome: 'SiciliaPreziosa · Come si gioca a cavadduzzu', url: 'https://www.siciliapreziosa.it/curiosita/come-si-gioca-a-cavadduzzu-gioco-di-carte-siciliano/' }],
  },

  cucu: {
    chiave: 'Il re blocca lo scambio e il cavallo lo fa saltare: entrambi si tengono scoperti.',
    esempio: { riga: 'Ha un re: lo scambio non si fa.',
      carte: [{ chi: 'Tu', carte: ['B4'] }, { chi: 'Chi viene dopo', carte: ['C10'], segno: 'Cucù!' }] },
    breve: [
      { ico: 'mazziere', testo: 'Ognuno ha una carta e 3 vite. Il re e il cavallo si tengono scoperti.' },
      { ico: 'scambia', testo: 'A turno ognuno tiene la carta o la scambia con chi viene dopo.' },
      { ico: 'mazzo', testo: 'Il mazziere, per ultimo, può cambiarla con una del mazzo.' },
      { ico: 'scopri', testo: 'Si scoprono le carte: chi ha la più bassa perde una vita.' },
      { ico: 'traguardo', testo: 'Chi resta senza vite esce. Vince l’ultimo rimasto.' },
    ],
    puntiTitolo: 'Le carte',
    punti: [{ voci: [
      { carte: ['B1'], nome: 'La più bassa', valore: 'asso' }, { carte: ['B10'], nome: 'La più alta', valore: 're' },
    ] }],
    puntiNota: 'Il seme non conta.',
    passi: [
      'Ognuno riceve una carta coperta; il re e il cavallo si girano subito. Il re è la più alta e l’asso la più bassa. Il seme non conta.',
      'Ognuno tiene la carta o la scambia con chi viene dopo. Il re blocca lo scambio («cucù!»); il cavallo lo fa passare al giocatore successivo. Il mazziere, per ultimo, può cambiarla con una del mazzo.',
      'Si scoprono le carte: chi ha la più bassa perde una vita. Chi resta senza vite esce. Vince l’ultimo rimasto.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Possono giocare da 3 a 20 persone, con il mazzo da 40 carte.',
        'Ognuno ha 3 vite e riceve una carta coperta.',
      ] },
      { titolo: 'Il turno', punti: [
        'Ognuno tiene la sua carta, oppure la scambia con quella di chi viene dopo.',
        'Di solito il re e il cavallo si tengono scoperti dall’inizio della mano: tutti sanno chi li ha.',
        'Se chi viene dopo ha un re, dice «cucù!» e non scambia.',
        'Di solito il cavallo fa saltare lo scambio: si scambia con il giocatore successivo. Se il cavallo è del mazziere, si prende una carta dal mazzo.',
        'Il mazziere gioca per ultimo: tiene la sua carta o ne prende una dal mazzo. Se dal mazzo esce un re, tiene la sua.',
      ] },
      { titolo: 'Vite e fine', punti: [
        'Alla fine si scoprono tutte le carte.',
        'Chi ha la carta più bassa perde una vita. Se sono più d’uno, la perdono tutti.',
        'Se tutti i giocatori rimasti stanno per perdere insieme l’ultima vita, si rigioca la mano.',
        'Chi resta senza vite esce. Vince l’ultimo rimasto.',
        'Le vite sono segnalini senza valore.',
      ], esempio: {
        testo: 'Anna e Bruno hanno un 2, tu un fante: Anna e Bruno perdono una vita tutti e due.',
        carte: [{ chi: 'Anna', carte: ['C2'] }, { chi: 'Bruno', carte: ['S2'] }, { chi: 'Tu', carte: ['B8'] }],
      } },
      { titolo: 'Il Morto', punti: [
        'È il modo di giocare di Bari. Il re e il cavallo si mostrano solo quando qualcuno chiede lo scambio.',
        'Chi è fuori è un morto, e prova a far parlare chi è ancora in gioco. Chi gli risponde gli cede una vita.',
        'Il morto tocca «Mi ha parlato!» e indica chi è stato. Può farlo una volta per mano.',
        'Chi è accusato dice se è vero. Se dice di no, o se passano 10 secondi, decide il mazziere.',
        'Il mazziere non si può accusare. Se non decide entro 15 secondi, decide chi ospita il tavolo.',
        'Chi cede l’ultima vita cede anche la carta: il morto continua la mano al suo posto.',
        'Quando restano in due, nessuno può più rientrare così.',
        'Se tutti perdono l’ultima vita insieme, rientrano tutti con una vita. Succede una volta sola per partita.',
      ] },
      { titolo: 'Chi è fuori', punti: [
        'Chi è fuori può dire in segreto chi avrà la carta più bassa. Lo vedono tutti quando si scoprono le carte.',
        'Il pronostico è un’idea nostra: non fa vincere e non fa perdere vite.',
      ] },
    ],
    carte: 'Dalla più bassa: asso, 2, 3, 4, 5, 6, 7, fante, cavallo, re. Il seme non conta.',
    parole: [
      ['Cucù', 'la parola che dice chi ha il re per rifiutare lo scambio.'],
      ['Cavallo', 'fa saltare lo scambio: si scambia con il giocatore successivo.'],
      ['Mazziere', 'chi dà le carte e gioca per ultimo.'],
      ['Morto', 'chi ha perso tutte le vite.'],
    ],
    fonti: [PG('cuckoo/cuckoo.html', 'Cuckoo (Cucù)'), WP('Cucù_(gioco_di_carte)', 'Cucù')],
  },

  asino: {
    chiave: 'La carta del vicino si pesca coperta: si può cambiare idea, ma non si sa che cosa si prende.',
    esempio: { riga: 'Scarti i due sette. Restano il re e il 4.', presi: ['D7', 'S7'],
      carte: [{ chi: 'Tu', carte: ['D7', 'S7', 'C10', 'B4'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Si toglie una carta coperta e si danno tutte le altre.' },
      { ico: 'scarta', testo: 'Ognuno scarta le coppie di carte dello stesso valore.' },
      { ico: 'carte', testo: 'A turno si pesca una carta coperta da chi ha giocato prima.' },
      { ico: 'spunta', testo: 'Chi finisce le carte è salvo.' },
      { ico: 'traguardo', testo: 'Chi resta con l’ultima carta è l’asino.' },
    ],
    passi: [
      'Il mazziere toglie una carta senza guardarla e dà tutte le altre. Poi ognuno scarta le coppie di carte dello stesso valore.',
      'A turno ogni giocatore pesca una carta coperta da chi ha appena giocato. Se fa coppia con una delle sue, scarta la coppia.',
      'Chi finisce le carte è salvo. Chi resta con l’ultima carta, quella senza gemella, è l’asino.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Possono giocare da 2 a 8 persone, con il mazzo da 40 carte.',
        'Il mazziere toglie una carta senza farla vedere a nessuno, poi dà tutte le altre, una alla volta.',
        'Qualcuno può avere una carta in meno: va bene così.',
        'Ognuno scarta le coppie dello stesso valore: due assi, due re, due cinque. Il seme non conta.',
      ], esempio: {
        testo: 'Hai due sette, un re e un 4: scarti i due sette e resti con il re e il 4.',
        carte: [{ chi: 'Tu', carte: ['D7', 'S7', 'C10', 'B4'] }],
      } },
      { titolo: 'Il turno', punti: [
        'Comincia chi ha più carte in mano.',
        'Si pesca una carta coperta dal giocatore alla propria sinistra, quello che ha appena giocato.',
        'Prima di prendere una carta la si può alzare e poi cambiare idea. Solo chi la tiene in mano sa che carta è.',
        'Se la carta fa coppia con una di quelle in mano, la coppia si scarta.',
        'Poi tocca al giocatore di destra.',
        'Qui le carte coperte si mescolano a ogni turno: nessuno sa dov’è finita una carta.',
      ] },
      { titolo: 'Fine', punti: [
        'Chi resta senza carte è salvo e non gioca più.',
        'Alla fine resta una carta sola, senza gemella: chi ce l’ha è l’asino.',
        'Chi vuole gioca con la penitenza: chi si è salvato vota una penitenza per l’asino, scegliendola fra tre.',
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
    chiave: 'Alla 63 si deve arrivare con il tiro giusto: chi fa di più torna indietro.',
    esempio: { riga: 'Avanzi di tre caselle fino alla 63, poi torni indietro di due.',
      carte: [{ chi: 'Sei alla', segni: ['60'] }, { chi: 'Fai', segni: ['5'] }, { chi: 'Ti fermi alla', segni: [{ t: '61', on: true }] }] },
    breve: [
      { ico: 'dado', testo: 'A turno si lanciano due dadi e si avanza della somma.' },
      { ico: 'avanti', testo: 'Chi arriva su un’oca avanza di nuovo dello stesso numero di caselle.' },
      { ico: 'ferma', testo: 'Le altre caselle illustrate spostano o fermano la pedina.' },
      { ico: 'traguardo', testo: 'Vince chi arriva per primo alla 63.' },
    ],
    puntiTitolo: 'Le caselle',
    punti: [{ nome: 'Le oche', segni: ['5', '9', '14', '18', '23', '27', '32', '36', '41', '45', '50', '54', '59'] }, { nome: 'Le altre', voci: [
      { segno: '6', nome: 'Ponte', valore: 'vai alla 12' }, { segno: '19', nome: 'Locanda', valore: 'salti un turno' },
      { segno: '31', nome: 'Pozzo', valore: 'resti fermo' }, { segno: '52', nome: 'Prigione', valore: 'resti fermo' },
      { segno: '42', nome: 'Labirinto', valore: 'torni alla 39' }, { segno: '58', nome: 'Scheletro', valore: 'torni al via' },
    ] }],
    passi: [
      'Tutte le pedine partono dal via. A turno si lanciano due dadi e si avanza della somma.',
      'Chi arriva su un’oca avanza di nuovo dello stesso numero di caselle. Le altre caselle illustrate spostano o fermano la pedina.',
      'Vince chi arriva per primo alla casella 63.',
    ],
    sezioni: [
      { titolo: 'Il turno', punti: [
        'Si lanciano due dadi e si avanza della somma.',
        'Chi arriva su una casella occupata prende il posto dell’altra pedina, che va nella casella da cui lui è partito.',
        'Si tira a sorte chi lancia per primo.',
      ] },
      { titolo: 'Le oche', punti: [
        'Le oche sono alle caselle 5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54 e 59.',
        'Chi arriva su un’oca avanza di nuovo dello stesso numero di caselle. Se trova un’altra oca, avanza ancora.',
        'Dal via, con 6 e 3 si va alla 26 e con 5 e 4 si va alla 53: con le oche si arriverebbe subito alla 63.',
      ], esempio: {
        testo: 'Sei alla 7 e fai 2: arrivi alla 9, un’oca. Avanzi ancora di 2 e ti fermi alla 11.',
      } },
      { titolo: 'Le caselle', punti: [
        'Alla 6 c’è il ponte: si va alla 12.',
        'Alla 19 c’è la locanda: si salta un turno.',
        'Alla 31 c’è il pozzo e alla 52 la prigione: si resta fermi finché non arriva un altro giocatore a prendere il posto.',
        'Alla 42 c’è il labirinto: si torna alla 39.',
        'Alla 58 c’è lo scheletro: si torna al via.',
        'Se si gioca in due ed entrambi sono fermi, tornano liberi.',
      ] },
      { titolo: 'Fine', punti: [
        'Alla 63 si deve arrivare con il tiro giusto.',
        'Se il tiro è troppo alto, si arriva alla 63 e si torna indietro di tante caselle quanti sono i punti in più.',
        'Chi, tornando indietro, trova un’oca indietreggia ancora dello stesso numero di caselle.',
      ], esempio: {
        testo: 'Sei alla 60 e fai 5: avanzi di tre caselle fino alla 63, poi torni indietro di due. Ti fermi alla 61.',
      } },
    ],
    parole: [
      ['Via', 'la casella di partenza, prima della 1.'],
      ['Oca', 'la casella che fa ripetere il tiro.'],
    ],
    fonti: [WP('Gioco_dell%27oca', 'Gioco dell’oca')],
  },

  'sette-e-mezzo': {
    chiave: 'Bisogna avvicinarsi a sette e mezzo senza superarlo: chi lo supera sballa e perde il gettone.',
    esempio: { riga: '6 e mezzo. Con il 2 fai 8 e mezzo: hai sballato.',
      carte: [{ chi: 'Hai', carte: ['C6', 'S9'] }, { chi: 'Poi', carte: ['B2'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Ognuno riceve una carta coperta e mette un gettone.' },
      { ico: 'carte', testo: 'A turno si chiede carta o si sta.' },
      { ico: 'ferma', testo: 'Chi supera sette e mezzo sballa: il gettone va al banco.' },
      { ico: 'gettone', testo: 'Il banco gioca per ultimo: chi fa più di lui riceve un gettone.' },
      { ico: 'traguardo', testo: 'Dopo 10 mani vince chi ha più gettoni.' },
    ],
    puntiTitolo: 'Le carte',
    punti: [{ voci: [
      { carte: ['C1'], nome: 'Asso', valore: '1' }, { carte: ['C2', 'C5', 'C7'], nome: 'Dal 2 al 7', valore: 'il numero' },
      { carte: ['S8', 'S9', 'S10'], nome: 'Figure', valore: 'mezzo' }, { carte: ['D10'], nome: 'Re di denari', valore: 'matta' },
    ] }],
    passi: [
      'Ognuno riceve una carta coperta e mette in gioco un gettone. L’asso vale 1, le carte dal 2 al 7 il loro numero, le figure mezzo punto. Il re di denari è la matta.',
      'A turno ogni giocatore chiede carta o sta. Chi supera sette e mezzo sballa e il gettone va al banco.',
      'Alla fine gioca il banco. Chi ha più punti del banco riceve un gettone, chi ne ha uguali o meno lo cede. Dopo 10 mani vince chi ha più gettoni.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Possono giocare da 2 a 12 persone. Uno tiene il banco e gli altri giocano contro di lui.',
        'Il primo a tenere il banco è il capotavola.',
        'Ognuno riceve una carta coperta e mette in gioco un gettone, senza valore.',
      ] },
      { titolo: 'Il turno', punti: [
        'A turno ogni giocatore chiede carta o sta. Le carte chieste arrivano scoperte.',
        'Chi supera sette e mezzo **sballa** e perde il gettone.',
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
        'Chi finisce i gettoni resta a guardare la partita.',
        'I gettoni sono di gioco: non si comprano e non si vincono.',
      ] },
    ],
    carte: 'L’asso vale 1 e le carte dal 2 al 7 il loro numero. Fante, cavallo e re valgono mezzo punto. Il re di denari è la matta: vale quanto conviene a chi ce l’ha.',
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
      { ico: 'gettone', testo: 'Ognuno riceve carte figura e gettoni. Una parte dei gettoni va nei premi.' },
      { ico: 'voce', testo: 'Le carte avanzate vanno all’asta: vince l’offerta più alta.' },
      { ico: 'scopri', testo: 'Poi escono le carte del mercante: chi ha la figura uguale la perde.' },
      { ico: 'scambia', testo: 'Intanto si possono comprare e vendere le figure rimaste.' },
      { ico: 'traguardo', testo: 'Alla fine chi ha la gemella di una carta premio prende quel premio.' },
    ],
    puntiTitolo: 'I gettoni',
    punti: [{ voci: [
      { ico: 'gettone', nome: 'Gettoni nei premi, a testa', valore: '5' }, { nome: 'Carte premio', valore: '3' },
      { nome: 'Rilanci all’asta', valore: '1, 2 o 5' },
    ] }],
    puntiNota: 'Vince chi ha più gettoni.',
    passi: [
      'Ognuno riceve alcune carte figura e dei gettoni senza valore. Una parte dei gettoni va nei premi. Il mercante è il capotavola e gioca anche lui.',
      'Le carte avanzate vanno all’asta. Poi le carte del mercante escono una alla volta: chi ha la figura uguale la perde. Intanto si possono comprare e vendere le figure rimaste.',
      'Alla fine si scoprono le carte premio, dalla più piccola alla più ricca: chi ha la figura uguale prende il premio. Vince chi ha più gettoni.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Possono giocare da 3 a 20 persone. Si usano 2 mazzi uguali di 40 figure disegnate da Desco: uno per i giocatori, uno per il mercante.',
        'Il mercante è il capotavola, e gioca anche lui.',
        'Ognuno mette 5 gettoni nei premi e riceve lo stesso numero di carte, che tiene scoperte.',
        'Tutti possono vedere le carte degli altri sul telefono. La TV le mostra quando ne restano poche.',
        'Dal mazzo del mercante si mettono da parte, coperte, 3 carte premio.',
      ] },
      { titolo: 'L’asta', punti: [
        'Le carte avanzate si vendono all’asta, da 1 a 3 alla volta.',
        'Si rilancia di 1, 2 o 5 gettoni.',
        'Dopo l’ultima offerta il tavolo conta fino a tre, poi la carta è venduta.',
        'I gettoni offerti vanno nei premi.',
      ] },
      { titolo: 'La scoperta', punti: [
        'Le carte del mercante escono una alla volta, da sole.',
        'Chi ha la figura uguale perde la sua carta.',
        'Ognuno può mettere in vendita le sue figure e fare un’offerta per quelle degli altri.',
        'Il mercante si ferma due volte, per lasciare il tempo di trattare.',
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
    chiave: 'Si risponde una volta sola: la risposta non si può cambiare. Chi dà per primo la risposta giusta prende più punti.',
    breve: [
      { ico: 'tv', testo: 'La TV mostra una domanda e 4 risposte. Una sola è giusta.' },
      { ico: 'telefono', testo: 'Ognuno risponde dal telefono prima che finisca il tempo.' },
      { ico: 'scopri', testo: 'Finito il tempo si scopre la risposta giusta.' },
      { ico: 'lampo', testo: 'La prima risposta giusta vale 3 punti, la seconda 2, le altre 1.' },
      { ico: 'traguardo', testo: 'Vince chi ha più punti. In caso di parità si fa lo spareggio.' },
    ],
    punti: [{ voci: [
      { nome: 'Prima risposta giusta', valore: '3' }, { nome: 'Seconda risposta giusta', valore: '2' }, { nome: 'Altre risposte giuste', valore: '1' },
      { nome: 'Risposta sbagliata', valore: '0' }, { nome: 'Nessuna risposta', valore: '0' },
    ] }],
    passi: [
      'La TV mostra una domanda e 4 risposte. Una sola è giusta.',
      'Ognuno sceglie la risposta dal telefono, prima che finisca il tempo. Gli altri vedono solo che ha risposto.',
      'Si scopre la risposta giusta: chi risponde giusto per primo prende più punti. Vince chi ne ha di più.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Possono giocare da 2 a 30 persone, ognuno per sé.',
        'Il capotavola sceglie l’argomento delle domande: storia, geografia, scienza e natura, cinema e TV, musica, sport, arte e libri, cucina, carte e giochi, oppure feste e tradizioni.',
        'Con gli argomenti misti le domande cambiano argomento ogni volta. Le domande sulle feste escono solo se si sceglie «Feste e tradizioni».',
        'Si può scegliere anche la difficoltà: facile, media, difficile o crescente. Con «Crescente» si comincia dalle domande facili e si finisce con quelle difficili.',
        'Di solito le domande sono 10. Si può scegliere di farne 15 o 20.',
        'Di solito per rispondere ci sono 20 secondi. Se ne possono scegliere 10 o 30, oppure si può giocare senza limite di tempo.',
        'Le domande e l’ordine delle risposte cambiano a ogni partita.',
      ] },
      { titolo: 'La domanda', passi: [
        'La domanda e le 4 risposte compaiono sulla TV e sui telefoni. Parte il conto alla rovescia.',
        'Ognuno tocca la sua risposta, che poi non si può più cambiare.',
        'Quando hanno risposto tutti, o quando il tempo finisce, la risposta giusta si scopre da sola.',
        'Dopo circa 6 secondi arriva la domanda successiva. Il capotavola può andare avanti prima.',
      ], punti: [
        'Se c’è un limite di tempo, la domanda si chiude quando il tempo finisce o quando hanno risposto tutti. Se non c’è e qualcuno tarda, la chiude il capotavola.',
        'Chi non ha risposto non prende punti.',
      ] },
      { titolo: 'I punti', punti: [
        'La prima risposta giusta che arriva al tavolo vale 3 punti, la seconda 2, le altre giuste 1.',
        'Chi risponde prima ma sbaglia non toglie i punti in più agli altri: conta l’ordine delle risposte giuste.',
        'Una risposta sbagliata non toglie punti.',
        'Con la regola «1 punto a tutti», ogni risposta giusta vale 1 punto e la velocità non conta.',
      ] },
      { titolo: 'Spareggio', punti: [
        'Se dopo l’ultima domanda i primi sono pari, c’è una domanda in più. Contano solo le loro risposte: gli altri rispondono per gioco.',
        'Vince chi dà per primo la risposta giusta, e prende 1 punto in più.',
        'Se nessuno la indovina, si fa un’altra domanda, fino a 3. Poi vincono insieme.',
        'Senza spareggio, i primi a pari punti vincono insieme.',
        'Se nessuno ha fatto punti, non vince nessuno.',
      ] },
    ],
    parole: [
      ['Chiudere la domanda', 'nelle partite senza limite di tempo, il capotavola scopre la risposta giusta senza aspettare chi manca.'],
      ['Spareggio', 'la domanda in più per i primi a pari punti.'],
    ],
    fonti: [WP('Quiz')],
  },
  'nomi-cose-citta': {
    chiave: 'Una parola che ha scritto anche un altro vale la metà: conviene cercare quella a cui nessuno pensa.',
    esempio: { riga: 'Lettera M, frutta e verdura: Anna e Bruno 5 punti, Carla 10.',
      carte: [{ chi: 'Anna', segni: ['mela'] }, { chi: 'Bruno', segni: ['mela'] }, { chi: 'Carla', segni: [{ t: 'mango', on: true }] }] },
    breve: [
      { ico: 'matita', testo: 'Esce una lettera: ognuno scrive una parola per ogni categoria.' },
      { ico: 'voce', testo: 'Il primo che le ha scritte tutte dice «Finito».' },
      { ico: 'ferma', testo: 'Gli altri hanno ancora 20 secondi per scrivere.' },
      { ico: 'scopri', testo: 'Si leggono le parole, una categoria alla volta.' },
      { ico: 'traguardo', testo: 'Dopo l’ultima manche vince chi ha più punti.' },
    ],
    punti: [{ voci: [
      { nome: 'Parola che hai scritto solo tu', valore: '10' }, { nome: 'Stessa parola di un altro', valore: '5' },
      { nome: 'Sei l’unico con una parola valida', valore: '20' }, { nome: 'Mancante o annullata', valore: '0' },
    ] }],
    passi: [
      'Esce una lettera. Ognuno scrive una parola per ogni categoria, tutte con quella lettera.',
      'Il primo che le ha scritte tutte dice «Finito»: gli altri hanno ancora 20 secondi.',
      'Si leggono le parole, una categoria alla volta, si controlla se esistono e si contano i punti. Dopo l’ultima manche vince chi ha più punti.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Possono giocare da 2 a 20 persone, ognuno per sé.',
        'Si giocano 5 manche con 5 categorie: nomi, cose, città, animali, frutta e verdura.',
        'Prima di cominciare si può scegliere di giocare con 3 o 7 categorie, o con quelle di Natale.',
        'A ogni manche esce una lettera nuova. Non escono mai H, J, K, Q, W, X, Y, Z.',
      ] },
      { titolo: 'La manche', punti: [
        'Si scrive una parola per categoria. Ogni parola comincia con la lettera uscita e ha almeno 2 lettere.',
        'Chi le scrive tutte per primo tocca «Finito». Da quel momento gli altri hanno 20 secondi.',
        'Chi non trova altre parole tocca «Non so altro». Quando tutti hanno finito, la manche si chiude subito.',
        'Con la regola «Stop subito» gli altri si fermano appena uno finisce.',
        'Se nessuno riesce a finire, il capotavola ferma la manche.',
      ] },
      { titolo: 'La lettura', punti: [
        'Si leggono le parole di una categoria, poi si passa alla categoria successiva.',
        'Maiuscole e accenti non contano: «Cantù» e «cantu» sono la stessa parola.',
        'La lettura va avanti da sola. Solo il capotavola può farla andare più in fretta, con «Avanti».',
      ] },
      { titolo: 'Le parole valide', punti: [
        'Controlliamo noi se una parola esiste ed è della categoria giusta. Se la troviamo, vale e nessuno la può contestare.',
        'Se non la troviamo, si vota: chi l’ha scritta la difende a voce e gli altri decidono.',
        'Resta se la accetta almeno la metà di chi vota, oppure se l’hanno scritta tutti. Se nessuno vota, si annulla.',
        'Se abbiamo un dubbio, per esempio per un errore di battitura, la parola vale, ma si può contestare.',
        'Una parola contestata si annulla se più della metà dei voti è contraria. In parità resta valida.',
        'Se per una parola contestata c’è un solo voto ed è contrario, come può succedere in 2, decide chi l’ha scritta.',
        'Due parole quasi uguali, come «mela» e «mele», valgono come la stessa se il tavolo è d’accordo.',
      ] },
      { titolo: 'I punti', punti: [
        '**10 punti** per una parola che nessun altro ha scritto.',
        '**5 punti** se un altro ha scritto la stessa parola.',
        '**20 punti** a chi in quella categoria è l’unico ad avere una parola valida.',
        'Nessun punto per una parola mancante, annullata, di una lettera sola o con un’altra iniziale.',
        'Se nessuno fa punti in tutta la partita, non vince nessuno.',
      ], esempio: {
        testo: 'Lettera M, frutta e verdura. Anna e Bruno scrivono «mela», Carla scrive «mango»: Anna e Bruno prendono 5 punti, Carla 10.',
      } },
    ],
    parole: [
      ['Manche', 'un giro con una lettera: si scrive, si leggono le parole, si contano i punti.'],
      ['Finito', 'quello che dice chi ha riempito tutte le categorie: fa partire gli ultimi secondi.'],
      ['Contestare', 'dire che una parola non vale: poi si vota.'],
    ],
    fonti: [WP('Nomi,_cose,_città'), { nome: 'Elenco di parole · WordNet', url: 'https://wordnet.princeton.edu/' }, { nome: 'Elenco di parole · MultiWordNet (CC BY 3.0)', url: 'https://multiwordnet.fbk.eu/' },
      { nome: 'Elenco delle città · GeoNames (CC BY 4.0)', url: 'https://www.geonames.org/' }, { nome: 'Elenco dei comuni · ISTAT (CC BY 3.0)', url: 'https://www.istat.it/' }],
  },
  // Mimi: tradizione orale (games/mimi/rules.js dice che cosa è stato riletto e che cosa è una scelta nostra)
  mimi: {
    chiave: 'Chi mima non parla e non indica oggetti. La parola la vede solo lui, sul suo telefono.',
    breve: [
      { ico: 'persone', testo: 'Si gioca in due squadre, oppure ognuno per sé.' },
      { ico: 'gioca', testo: 'Chi mima tocca «Via»: parte il tempo e vede la parola.' },
      { ico: 'voce', testo: 'La sua squadra indovina a voce. Se si gioca ognuno per sé, indovinano tutti.' },
      { ico: 'spunta', testo: 'Ogni parola indovinata dà punti, e ne arriva un’altra.' },
      { ico: 'traguardo', testo: 'Vince chi ha più punti quando tutti hanno mimato.' },
    ],
    puntiTitolo: 'I punti',
    punti: [{ voci: [
      { nome: 'Indovinata, a squadre', valore: '1' }, { nome: 'Indovinata, ognuno per sé', valore: '1 e 1' }, { nome: 'Passo o tempo scaduto', valore: '0' },
    ] }],
    puntiNota: 'Se si gioca ognuno per sé, prende 1 punto chi indovina la parola e 1 punto chi la mima.',
    passi: [
      'Uno mima e gli altri indovinano a voce: solo la sua squadra, oppure tutti se si gioca ognuno per sé.',
      'Chi mima tocca «Via» e vede la parola. Quando qualcuno la indovina lo segna sul telefono e ne arriva un’altra.',
      'Quando il tempo scade tocca a un altro. Vince chi ha più punti alla fine dei giri.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'A squadre possono giocare da 4 a 20 persone: i Gialli e gli Azzurri si siedono alternati.',
        'Se si gioca ognuno per sé, si può essere da 3 a 8. In 3 si gioca sempre così.',
        'In 4, a squadre, il capotavola può cambiare le coppie prima di cominciare.',
        'Prima di cominciare si scelgono anche il tempo, i giri e le parole: tutte, di Natale o per i più piccoli.',
      ] },
      { titolo: 'Il turno', passi: [
        'Chi mima tocca «Via»: parte il tempo e sul suo telefono compare la parola.',
        'Mima senza parlare, e gli altri dicono le parole ad alta voce.',
        'A squadre, quando la sua squadra indovina, tocca «Indovinata». Se si gioca ognuno per sé, tocca il nome di chi l’ha detta per primo.',
        'Se la parola è troppo difficile tocca «Passo»: ne arriva un’altra, senza punto.',
        'Quando il tempo scade il turno finisce. La parola rimasta non vale e si scopre a tutti.',
      ] },
      { titolo: 'Che cosa vale', punti: [
        'Chi mima decide se la parola detta è quella giusta.',
        'Chi mima non parla, non fa versi e non muove le labbra.',
        'Non indica gli oggetti nella stanza e non scrive lettere nell’aria.',
        'Quando si gioca a squadre, gli avversari non possono suggerire.',
      ] },
      { titolo: 'Turni e fine', punti: [
        'In un giro mimano tutti una volta. A squadre si alternano una squadra e l’altra.',
        'Se una squadra ha un giocatore in meno, qualcuno in quella squadra mima una volta in più.',
        'Finiti i giri, vince chi ha più punti. La partita può finire in parità.',
        'Se il telefono di chi mima si spegne, il capotavola chiude il turno.',
      ] },
      { titolo: 'Usi di casa', punti: [
        'Il mimo si gioca a voce e ogni casa ha le sue regole. Qui valgono gli usi più comuni.',
        'In un turno si fanno più parole: indovinata una, ne arriva subito un’altra.',
        'Chi mima può toccare «Passo» quante volte vuole, ma senza punto.',
        'A squadre si può scegliere di rubare l’ultima parola: quando il tempo scade, l’altra squadra dice una sola risposta. Se è giusta prende 1 punto.',
      ] },
      { titolo: 'A distanza', punti: [
        'Gli altri devono vedere chi mima: oltre a Desco serve una videochiamata.',
      ] },
    ],
    parole: [
      ['Mimo', 'chi fa indovinare la parola con i gesti, senza parlare.'],
      ['Passo', 'lasciare la parola e passare a un’altra, senza punto.'],
      ['Giro', 'tutti i turni che servono perché ognuno mimi una volta.'],
    ],
    fonti: [{ nome: 'Wikipedia in inglese · Charades', url: 'https://en.wikipedia.org/wiki/Charades' }],
  },
  // Dama italiana (games/dama/rules.js dice che cosa è stato riletto e che cosa no)
  dama: {
    chiave: 'Se si può prendere, si deve prendere. La pedina non può prendere la dama.',
    breve: [
      { ico: 'persone', testo: 'Si gioca in due: uno ha il Bianco, l’altro il Nero.' },
      { ico: 'gioca', testo: 'Muove per primo il Bianco.' },
      { ico: 'avanti', testo: 'La pedina va in avanti, di una casella.' },
      { ico: 'spunta', testo: 'Si prende saltando un pezzo avversario vicino.' },
      { ico: 'traguardo', testo: 'Vince chi prende tutti i pezzi dell’avversario o lo blocca.' },
    ],
    passi: [
      'Ognuno ha 12 pedine sulle caselle scure. Muove per primo il Bianco.',
      'A turno si muove un pezzo in diagonale, di una casella. Se si può prendere, si deve prendere.',
      'Vince chi prende tutti i pezzi dell’avversario o lo lascia senza mosse.',
    ],
    sezioni: [
      { titolo: 'I pezzi', punti: [
        'La pedina muove in diagonale, solo in avanti, di una casella.',
        'La pedina che arriva sull’ultima riga diventa dama.',
        'La dama muove in diagonale di una casella, avanti e indietro.',
      ] },
      { titolo: 'La presa', punti: [
        'Si prende saltando un pezzo avversario vicino, se la casella dietro è libera.',
        'Dalla casella di arrivo si continua a prendere finché si può.',
        'La pedina prende solo in avanti e non prende la dama.',
        'La dama prende in tutte le direzioni.',
      ] },
      { titolo: 'Quale presa', passi: [
        'Bisogna prendere più pezzi possibile.',
        'A parità, si deve prendere con la dama.',
        'A parità, si devono prendere più dame.',
        'A parità, si deve fare la presa dove si incontra prima una dama.',
      ] },
      { titolo: 'Fine', punti: [
        'Perde chi resta senza pezzi o non può più muovere.',
        'È patta se la stessa posizione si ripete tre volte con lo stesso giocatore di turno.',
        'È patta anche dopo 40 mosse di dama a testa, senza prese e senza muovere pedine.',
      ] },
      { titolo: 'Proporre la patta', punti: [
        'Si può proporre la patta quando ognuno ha al massimo 6 pezzi. La proposta si fa insieme alla propria mossa.',
        'L’avversario può accettarla oppure rifiutarla continuando a giocare.',
        'Dopo un rifiuto si può riproporla solo dopo che l’ha proposta l’avversario.',
      ] },
    ],
    parole: [
      ['Pedina', 'il pezzo semplice: va solo in avanti.'],
      ['Dama', 'la pedina arrivata in fondo: va anche indietro.'],
      ['Patta', 'la partita finisce in parità.'],
    ],
    fonti: [{ nome: 'F.I.D. · Regolamento tecnico 2025 (cap. 1 e 2)', url: 'https://www.federdama.org/cms/index.php/federazione-1/statuti-e-regolamenti/regolamento-tecnico' },
      { nome: 'Wikipedia in inglese · Italian draughts', url: 'https://en.wikipedia.org/wiki/Italian_draughts' }],
  },
  // Scacchi: regole FIDE (games/scacchi/rules.js dice che cosa è stato riletto e che cosa no)
  scacchi: {
    chiave: 'Non si può lasciare il proprio re sotto scacco.',
    breve: [
      { ico: 'persone', testo: 'Si gioca in due: uno ha il Bianco, l’altro il Nero.' },
      { ico: 'gioca', testo: 'Muove per primo il Bianco, poi una mossa a testa.' },
      { ico: 'spunta', testo: 'Si prende andando sulla casa di un pezzo dell’avversario.' },
      { ico: 'corona', testo: 'Scacco: il re è attaccato e si deve salvare.' },
      { ico: 'traguardo', testo: 'Vince chi dà scacco matto.' },
    ],
    passi: [
      'Ognuno ha 16 pezzi: re, donna, 2 torri, 2 alfieri, 2 cavalli e 8 pedoni. Muove per primo il Bianco.',
      'A turno si muove un pezzo. Chi arriva su una casa con un pezzo dell’avversario lo prende. Chi ha il re sotto scacco deve toglierlo dallo scacco.',
      'Si vince con lo scacco matto: il re dell’avversario è sotto scacco e non può salvarsi.',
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
        'Promozione: il pedone che arriva in fondo diventa donna, torre, alfiere o cavallo. Sceglie chi muove.',
        'Arrocco: il re va di due case verso una torre e la torre lo scavalca. Solo se re e torre non hanno mai mosso e tra loro non c’è niente.',
        'Non si può arroccare se il re è sotto scacco, o se passa o arriva su una casa attaccata.',
        'Presa al varco: un pedone avanza di due case e finisce accanto a un pedone avversario. Quel pedone può prenderlo come se avesse fatto un passo solo, ma solo subito.',
      ] },
      { titolo: 'Fine', punti: [
        'Scacco matto: vince chi lo dà. Si vince anche se l’avversario abbandona.',
        'Stallo: chi deve muovere non ha mosse e non è sotto scacco. È patta.',
        'È patta anche se i due giocatori sono d’accordo, o se nessuno ha più i pezzi per dare matto.',
        'Si può chiedere la patta se la stessa posizione si ripete per la terza volta, o dopo 50 mosse a testa senza prese e senza mosse di pedone.',
      ] },
    ],
    parole: [
      ['Scacco', 'il re è attaccato.'],
      ['Scacco matto', 'il re è attaccato e non si può salvare.'],
      ['Patta', 'la partita finisce in parità.'],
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
      { ico: 'persone', testo: 'Si gioca in due, con 15 pedine a testa.' },
      { ico: 'dado', testo: 'Si lanciano due dadi e si muovono le pedine verso casa.' },
      { ico: 'ferma', testo: 'Non si entra dove l’avversario ha due pedine o più.' },
      { ico: 'spunta', testo: 'Chi colpisce una pedina sola la manda sulla barra.' },
      { ico: 'traguardo', testo: 'Vince chi fa uscire tutte le pedine.' },
    ],
    punti: [{ voci: [
      { ico: 'punti', nome: 'Partita semplice', valore: '1' }, { ico: 'punti', nome: 'Gammon', valore: '2' }, { ico: 'punti', nome: 'Backgammon', valore: '3' },
    ] }],
    passi: [
      'Il tavoliere ha 24 punte. I due giocatori muovono in versi opposti, ognuno verso la sua casa: le ultime 6 punte.',
      'A ogni turno si lanciano due dadi. Con ogni dado si muove una pedina di tante punte quante ne indica il dado.',
      'Chi ha tutte le pedine in casa comincia a farle uscire. Vince chi le fa uscire tutte e 15 per primo.',
    ],
    sezioni: [
      { titolo: 'Muovere', punti: [
        'Per cominciare si lancia un dado a testa. Chi fa il numero più alto muove per primo, con quei due numeri.',
        'Si possono usare tutti e due i dadi sulla stessa pedina.',
        'Si può arrivare su una punta vuota, su una propria o su una con una sola pedina avversaria.',
        'Una punta con due o più pedine avversarie è chiusa.',
        'Con un doppio si muove quattro volte quel numero.',
        'Se si può, si devono usare tutti e due i dadi. Se si può usarne uno solo, si usa il più alto.',
        'Chi non può muovere passa.',
      ] },
      { titolo: 'Colpire', punti: [
        'Chi arriva su una pedina avversaria isolata la colpisce e la manda sulla barra.',
        'Chi ha pedine sulla barra deve prima farle rientrare nella casa dell’avversario. Poi muove le altre.',
        'La pedina rientra sulla punta indicata dal dado, se non è chiusa.',
      ] },
      { titolo: 'Uscire', punti: [
        'Si fa uscire una pedina dalla punta indicata dal dado.',
        'Se su quella punta non ci sono pedine, se ne muove una da una punta più alta.',
        'Se non ce ne sono nemmeno più in alto, si fa uscire la pedina più lontana.',
      ] },
      { titolo: 'I punti', punti: [
        'La partita semplice vale 1 punto.',
        'Gammon: l’avversario non ha fatto uscire nessuna pedina. Vale 2 punti.',
        'Backgammon: l’avversario non ha fatto uscire pedine e ne ha una sulla barra o nella casa di chi vince. Vale 3 punti.',
      ] },
      { titolo: 'Il raddoppio', punti: [
        'Nelle partite a 3 e a 5 punti si gioca con il dado del raddoppio. All’inizio vale 1 e sta in mezzo.',
        'Prima di lanciare, chi è di turno può raddoppiare: la partita vale il doppio.',
        'Chi riceve il raddoppio accetta e prende il dado, oppure rifiuta e perde la partita al valore di prima.',
        'Solo chi ha il dado può raddoppiare di nuovo. Nessuno raddoppia due volte di fila.',
        'Il dado moltiplica i punti: un gammon con il dado a 2 vale 4 punti.',
        'Quando a un giocatore manca un solo punto per vincere, la partita successiva si gioca senza raddoppio (regola di Crawford). Poi il raddoppio torna disponibile.',
        'Chi vincerebbe l’incontro anche senza raddoppio non può raddoppiare.',
      ] },
    ],
    parole: [
      ['Punta', 'uno dei 24 triangoli del tavoliere.'],
      ['Casa', 'le ultime 6 punte del tuo percorso.'],
      ['Barra', 'la striscia in mezzo: lì aspettano le pedine colpite.'],
      ['Passi', 'quanti punti di dado ti mancano per far uscire tutte le pedine.'],
      ['Raddoppio', 'la proposta di far valere la partita il doppio: l’avversario accetta o perde subito.'],
      ['Partita di Crawford', 'la partita che si gioca quando a un giocatore manca un solo punto per vincere: non si può raddoppiare.'],
    ],
    fonti: [{ nome: 'Backgammon Galore · Rules of Backgammon', url: 'https://www.bkgm.com/rules.html' },
      { nome: 'WBGF · Tournament Rules, edizione 2.1', url: 'https://wbgf.info/tournament-rules' },
      { nome: 'USBGF · Tournament Rules 2025', url: 'https://usbgf.org/wp-content/uploads/2024/06/USBGF-rules-2025.pdf' },
      { nome: 'Wikipedia · Regole del backgammon', url: 'https://it.wikipedia.org/wiki/Regole_del_backgammon' },
      { nome: 'Wikipedia in inglese · Backgammon', url: 'https://en.wikipedia.org/wiki/Backgammon' }],
  },
  // Domino: pagat (games/domino/rules.js dice che cosa è stato riletto e che cosa è una scelta nostra)
  domino: {
    chiave: 'Si attacca solo una tessera con il numero uguale a un estremo della fila.',
    breve: [
      { ico: 'persone', testo: 'Possono giocare da 2 a 4 persone, ognuna per sé.' },
      { ico: 'mazziere', testo: 'In due si prendono 7 tessere, in tre o in quattro 5.' },
      { ico: 'gioca', testo: 'A turno si attacca una tessera a un estremo della fila.' },
      { ico: 'mazzo', testo: 'Chi non può pesca dal mucchio.' },
      { ico: 'traguardo', testo: 'Chi finisce le tessere segna i punti degli altri.' },
    ],
    punti: [{ voci: [
      { ico: 'punti', nome: 'Ogni tessera rimasta', valore: 'i suoi numeri' },
    ] }],
    puntiNota: 'La tessera 6 e 4 vale 10 punti per chi vince la mano.',
    passi: [
      'In due si prendono 7 tessere, in tre o in quattro 5. Le altre restano coperte: sono il mucchio.',
      'A turno si attacca una tessera a uno dei due estremi della fila, numero contro numero. Chi non può pesca dal mucchio.',
      'La mano finisce quando uno gioca l’ultima tessera, o quando nessuno può più giocare. Si contano i punti e si dà un’altra mano.',
    ],
    sezioni: [
      { titolo: 'Il turno', punti: [
        'Chi comincia la mano mette in tavola una tessera.',
        'Chi non può giocare pesca finché non trova una tessera giocabile. Le ultime 2 del mucchio non si pescano: se restano solo quelle, si passa.',
        'La tessera si attacca con il numero uguale a quello dell’estremo.',
        'Può pescare anche chi ha una tessera giocabile.',
        'Chi comincia la mano gioca la tessera che vuole.',
      ] },
      { titolo: 'I punti', punti: [
        'Ogni tessera vale la somma dei suoi due numeri.',
        'Chi gioca l’ultima tessera segna i punti rimasti in mano agli altri.',
        'A gioco bloccato vince la mano chi ha meno punti in mano: segna i punti degli altri meno i suoi.',
        'Se i punteggi più bassi sono uguali, non segna punti nessuno.',
      ] },
      { titolo: 'Fine', punti: [
        'Vince chi arriva per primo ai punti scelti dal tavolo (di solito 100).',
        'La mano successiva comincia dal giocatore seguente.',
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
    chiave: 'Un lancio senza punti fa perdere tutti i punti del turno.',
    breve: [
      { ico: 'persone', testo: 'Possono giocare da 2 a 8 persone, ognuna per sé.' },
      { ico: 'dado', testo: 'Si lanciano sei dadi.' },
      { ico: 'spunta', testo: 'Si tengono i dadi che fanno punti: 1, 5 e tris.' },
      { ico: 'ferma', testo: 'Ci si ferma e si segna, o si rilanciano gli altri dadi.' },
      { ico: 'traguardo', testo: 'Chi arriva a 10 000 apre l’ultimo giro.' },
    ],
    punti: [{ voci: [
      { ico: 'dado', nome: 'Ogni 1', valore: '100' }, { ico: 'dado', nome: 'Ogni 5', valore: '50' },
      { ico: 'dado', nome: 'Tre 1', valore: '1000' }, { ico: 'dado', nome: 'Tre dadi uguali', valore: '×100' },
    ] }],
    puntiNota: 'Tre 4 valgono 400, tre 6 valgono 600.',
    passi: [
      'Al suo turno ogni giocatore lancia sei dadi e mette da parte almeno un dado che fa punti.',
      'Il giocatore si ferma e segna i punti del turno, o rilancia i dadi rimasti. Se un lancio non fa punti, perde quelli del turno.',
      'Chi arriva a 10 000 punti apre l’ultimo giro: gli altri fanno ancora un turno a testa. Poi vince chi ha più punti.',
    ],
    sezioni: [
      { titolo: 'I punti', punti: [
        'Ogni 1 vale 100. Ogni 5 vale 50.',
        'Tre dadi uguali nello stesso lancio valgono 100 volte il loro numero: tre 4 valgono 400.',
        'Tre 1 valgono 1000.',
        'Gli altri dadi da soli non valgono niente.',
      ] },
      { titolo: 'Il turno', punti: [
        'Dopo ogni lancio si deve mettere da parte almeno un dado che fa punti.',
        'I dadi messi da parte non si rilanciano.',
        'Mano piena: se tutti e sei i dadi hanno fatto punti, si possono rilanciare tutti e sei e i punti del turno restano.',
        'Un tris vale solo se i tre dadi escono nello stesso lancio.',
      ] },
      { titolo: 'Fine', punti: [
        'Chi si ferma con 10 000 punti o più apre l’ultimo giro: ognuno degli altri fa ancora un turno.',
        'Dopo l’ultimo giro vince chi ha più punti. Se sono pari, vincono insieme.',
      ] },
    ],
    parole: [
      ['Tris', 'tre dadi uguali nello stesso lancio.'],
      ['Mano piena', 'tutti e sei i dadi hanno fatto punti: si rilanciano tutti.'],
      ['Traguardo', 'i punti che servono per vincere.'],
    ],
    fonti: [{ nome: 'Wikipedia in tedesco · Zehntausend', url: 'https://de.wikipedia.org/wiki/Zehntausend_(Spiel)' },
      { nome: 'Wikipedia in inglese · voce sul gioco', url: 'https://en.wikipedia.org/wiki/Farkle' },
      { nome: 'Busche e Neller · studio sul gioco (2017)', url: 'https://cs.gettysburg.edu/~tneller/papers/acg2017.pdf' }],
  },
  // Briscola chiamata: pagat (games/briscola-chiamata/rules.js dice che cosa è confermato e che cosa è una scelta nostra)
  'briscola-chiamata': {
    chiave: 'Chi ha la carta chiamata è il compagno, e non lo dice.',
    esempio: { riga: 'Chiami il re, scegli coppe: chi ha questa carta gioca con te.',
      carte: [{ chi: 'Carta chiamata', carte: ['C10'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Si gioca in 5, con 8 carte a testa. Non c’è mazzo.' },
      { ico: 'voce', testo: 'Nell’asta si chiama un valore di carta più basso dell’ultimo, o si passa.' },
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
      'Si gioca in 5, con 8 carte a testa. Nell’asta ognuno chiama un valore di carta più basso dell’ultimo, oppure passa.',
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
        'Ognuno chiama un valore di carta, oppure passa. Chi passa non parla più.',
        'Ogni chiamata deve essere più bassa dell’ultima: asso, tre, re, cavallo, fante, 7, 6, 5, 4, 2.',
        'Dopo il due si può chiamare ancora il due, ma si devono promettere più punti: 62, 63 e così via.',
        'L’asta finisce quando resta uno solo: è lui che ha chiamato.',
        'Se passano tutti, lo stesso mazziere ridà le carte.',
      ] },
      { titolo: 'Il compagno', punti: [
        'Chi ha chiamato sceglie il seme di briscola.',
        'La carta chiamata è quella del valore chiamato, nel seme di briscola. Chi ce l’ha è il compagno.',
        'Il compagno non lo dice: si scopre quando gioca la carta chiamata.',
        'Chi chiama una carta che ha in mano gioca da solo contro gli altri quattro.',
      ], esempio: {
        testo: 'Chiami il re e scegli coppe: chi ha il re di coppe gioca con te.',
        carte: [{ chi: 'Carta chiamata', carte: ['C10'] }],
      } },
      { titolo: 'Il gioco', punti: [
        'Gioca per primo chi sta dopo il mazziere. Poi gioca per primo chi ha fatto la presa.',
        'Ognuno gioca la carta che vuole: rispondere al seme non è obbligatorio.',
        'Prende la briscola più alta. Se nessuno gioca briscola, prende la carta più alta del primo seme giocato.',
      ] },
      { titolo: 'I punti', punti: [
        'Chi ha chiamato e il compagno devono fare almeno **61 punti**, o quelli che hanno promesso.',
        'Se la chiamata riesce, chi ha chiamato prende 2 punti, il compagno 1 e ognuno degli altri ne perde 1. Se fallisce è il contrario.',
        'Chi gioca da solo e riesce prende 4 punti e gli altri quattro ne perdono 1 a testa. Se fallisce è il contrario.',
        'Con 71 punti promessi o più tutto vale doppio. Da 81 vale triplo, da 91 quattro volte, da 101 cinque volte.',
        'Cappotto: se una parte fa tutte le prese, la smazzata vale doppio.',
      ] },
      { titolo: 'Fine', punti: [
        'In un giro ognuno fa il mazziere una volta: 5 smazzate.',
        'Finiti i giri, vince chi ha più punti. La partita può finire in parità.',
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
  // Scopa a 15, Cirulla, Traversone (14/12/2026): regole da fonti accertate in
  // docs/gaming-hub/ricerca/regole-da-fonti-accertate.md §6-§8, controllate sui motori (games/<id>/rules.js)
  'scopa-15': {
    chiave: 'Si prendono solo le carte che, con quella giocata, fanno 15. La carta uguale non si prende.',
    esempio: { riga: 'Il 6 fa 15 con l’asso e il fante: li prende.', presi: ['B1', 'C8'],
      carte: [{ chi: 'Giochi', carte: ['D6'] }, { chi: 'In tavola', carte: ['B1', 'C8', 'S3'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Si danno 3 carte a testa e 4 scoperte in tavola.' },
      { ico: 'prese', testo: 'Si prendono le carte che, sommate a quella giocata, fanno 15.' },
      { ico: 'carte', testo: 'La carta uguale non si prende. Se ci sono più prese possibili, si sceglie quale fare.' },
      { ico: 'scopa', testo: 'Chi svuota la tavola fa scopa: 1 punto.' },
      { ico: 'traguardo', testo: 'Finito il mazzo si contano i punti. Vince chi arriva a 11.' },
    ],
    punti: PUNTI_SCOPA,
    passi: [
      'Si danno 3 carte a testa e 4 scoperte in tavola. Finite le carte in mano, se ne danno altre 3.',
      'Si gioca una carta e si prendono le carte che, sommate a quella, fanno 15. La carta uguale non si prende. Se ci sono più prese possibili, si sceglie quale fare.',
      'Finito il mazzo si contano carte, denari, settebello, primiera e scope. Vince chi arriva a 11.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Si usa il mazzo da 40 carte. In 2 o in 3 ognuno gioca per sé, in 4 si gioca a coppie.',
        'Ognuno riceve 3 carte e 4 vanno scoperte in tavola.',
        'Quando tutti hanno finito le carte in mano, se ne danno altre 3 a testa.',
      ] },
      { titolo: 'Come si prende', punti: [
        'Si prendono le carte che, insieme alla carta giocata, fanno 15: una carta sola o più carte.',
        'A differenza della Scopa, non si prendono né la carta uguale né la somma: con un 7 non si prende un altro 7.',
        'Se si può prendere, si deve prendere.',
        'Se le prese possibili sono più d’una, si sceglie quale fare.',
      ], esempio: {
        testo: 'In tavola ci sono un sette, un otto, un cinque e un tre. Giochi un 7: prendi l’otto (7 + 8 fa 15), oppure il cinque e il tre (7 + 5 + 3 fa 15). Il sette non lo puoi prendere.',
        carte: [{ chi: 'Giochi', carte: ['D7'] }, { chi: 'In tavola', carte: ['C7', 'S8', 'B5', 'C3'] }],
      } },
      { titolo: 'Scopa', punti: [
        'Chi prende tutte le carte in tavola fa **scopa**: vale 1 punto.',
        'Con l’ultima carta della smazzata non si fa scopa.',
        'Alla fine, le carte rimaste in tavola vanno a chi ha preso per ultimo.',
      ] },
      { titolo: 'Punti e fine', punti: [
        'A fine smazzata valgono 1 punto ciascuno: avere più carte, avere più denari, il settebello e la primiera. In caso di parità il punto non va a nessuno.',
        'Ogni scopa vale 1 punto in più.',
        PRIMIERA,
        'Vince chi arriva a 11 con più punti degli altri. In caso di parità si gioca un’altra smazzata.',
      ] },
    ],
    carte: 'Per prendere, le carte dall’asso (1) al 7 valgono il loro numero, il fante 8, il cavallo 9, il re 10.',
    parole: [
      ['Scopa', 'prendere tutte le carte in tavola.'],
      ['Settebello', 'il sette di denari: vale 1 punto da solo.'],
      ['Scopa a undici', 'la variante in cui al posto del 15 si prende a 11.'],
    ],
    fonti: [WP('Scopa_(gioco)', 'Scopa'), PG('fishing/scopa.html', 'Scopa')],
  },

  cirulla: {
    chiave: 'Si prende anche a 15. L’asso prende tutto, se in tavola non ci sono assi. Se ci sono più prese, si sceglie.',
    esempio: { riga: 'Il 5 prende il re: 5 + 10 fa 15.', presi: ['C10'],
      carte: [{ chi: 'Giochi', carte: ['D5'] }, { chi: 'In tavola', carte: ['C10', 'S3'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Si danno 3 carte a testa e 4 scoperte in tavola.' },
      { ico: 'prese', testo: 'Si prende la carta uguale, la somma o le carte che, con quella giocata, fanno 15.' },
      { ico: 'voce', testo: 'Chi ha 3 carte che in tutto valgono 9 o meno bussa e fa 3 scope.' },
      { ico: 'scopa', testo: 'Chi svuota la tavola fa scopa: 1 punto.' },
      { ico: 'traguardo', testo: 'Vince chi arriva a 51.' },
    ],
    punti: [{ nome: '1 punto ciascuno', voci: [
      { ico: 'carte', nome: 'Più carte', valore: '1' }, { carte: ['D2', 'D5', 'D9'], nome: 'Più denari', valore: '1' },
      { carte: ['D7'], nome: 'Settebello', valore: '1' }, { carte: ['D7', 'C7', 'S7', 'B7'], nome: 'Primiera', valore: '1' },
      { ico: 'scopa', nome: 'Ogni scopa', valore: '1' },
    ] }, { nome: 'Denari', voci: [
      { carte: ['D1', 'D2', 'D3'], nome: 'Piccola', valore: '3-6' }, { carte: ['D8', 'D9', 'D10'], nome: 'Grande', valore: '5' },
    ] }, { nome: 'Bussate', voci: [
      { carte: ['B1', 'C3', 'S4'], nome: '9 o meno', valore: '3 scope' }, { carte: ['B5', 'C5', 'S5'], nome: 'Tre uguali', valore: '10 scope' },
    ] }],
    puntiNota: 'Chi prende tutti e 10 i denari vince la partita.',
    passi: [
      'Si danno 3 carte a testa e 4 scoperte in tavola. Se fanno 15 le prende il mazziere e fa una scopa; se fanno 30, due.',
      'Si gioca una carta e si prende la carta uguale, la somma, le carte che con quella fanno 15 o, con l’asso, tutta la tavola. Chi ha carte basse o tre carte uguali bussa e fa scope.',
      'Si contano scope, carte, denari, settebello, primiera, piccola e grande. Vince chi arriva a 51.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Si usa il mazzo da 40 carte. In 2 o in 3 ognuno gioca per sé, in 4 si gioca a coppie.',
        'Ognuno riceve 3 carte e 4 vanno scoperte in tavola. Finite le carte in mano, se ne danno altre 3.',
        'Se fra le 4 carte in tavola ci sono due assi o più, si ridanno le carte.',
        'Se le 4 carte in tavola fanno 15, il mazziere le prende e fa una scopa. Se fanno 30, fa due scope.',
      ] },
      { titolo: 'Come si prende', punti: [
        'Si prende la carta uguale, oppure più carte che sommate fanno il valore di quella giocata.',
        'Si prendono anche le carte che, insieme alla carta giocata, fanno 15.',
        'L’asso prende tutta la tavola se in tavola non c’è un altro asso. Se la tavola è vuota, l’asso resta lì.',
        'Se la carta giocata può prendere, si deve prendere. Se ci sono più prese possibili, si sceglie quale fare.',
      ], esempio: {
        testo: 'In tavola ci sono un 3, un 4 e un re. Giochi l’asso: in tavola non ci sono altri assi, quindi prendi tutto e fai scopa.',
        carte: [{ chi: 'Giochi', carte: ['C1'] }, { chi: 'In tavola', carte: ['D3', 'S4', 'B10'] }],
      } },
      { titolo: 'Le bussate', punti: [
        'Prima di giocare la prima delle 3 carte appena ricevute, chi ha 3 carte che in tutto valgono 9 o meno può bussare: fa 3 scope.',
        'Con tre carte uguali si bussa e si fanno 10 scope. Le due bussate non si sommano.',
        'Chi bussa mette le carte scoperte e poi le gioca come le altre. Chi gioca senza bussare ci rinuncia.',
      ] },
      { titolo: 'La matta', punti: [
        'Il sette di coppe è la **matta**: per bussare e per i 15 o i 30 del mazziere vale quanto serve, da 1 a 10.',
        'Chi bussa con la matta dice quanto vale, e quel valore resta anche per le prese, finché qualcuno non la prende.',
        'Nel conto dei punti è sempre il sette di coppe.',
      ] },
      { titolo: 'Punti e fine', punti: [
        'Ogni scopa vale 1 punto, anche quelle del mazziere e delle bussate.',
        'Valgono 1 punto ciascuno: avere più carte, avere più denari, il settebello e la primiera. In caso di parità il punto non va a nessuno.',
        'Piccola: chi ha asso, due e tre di denari fa 3 punti, uno in più per ogni denaro in fila, fino al sei.',
        'Grande: chi ha fante, cavallo e re di denari fa 5 punti.',
        'Chi prende tutti e 10 i denari vince la partita.',
        'Vince chi arriva a 51 con più punti degli altri. In caso di parità si gioca un’altra smazzata.',
      ] },
    ],
    carte: 'Per prendere, le carte dall’asso (1) al 7 valgono il loro numero, il fante 8, il cavallo 9, il re 10.',
    parole: [
      ['Bussare', 'mostrare 3 carte basse o uguali e fare scope.'],
      ['Matta', 'il sette di coppe, che per bussare vale quanto serve.'],
      ['Piccola', 'asso, due e tre di denari, e i denari che seguono in fila.'],
      ['Grande', 'fante, cavallo e re di denari.'],
    ],
    fonti: [PG('fishing/cirulla.html', 'Cirulla'), WP('Cirulla')],
  },

  traversone: {
    chiave: 'Si cerca di prendere meno punti possibile. L’asso di bastoni vale 11.',
    esempio: { riga: 'Non hai coppe: dai l’asso di bastoni a chi prende.',
      carte: [{ chi: 'Anna', carte: ['C3'] }, { chi: 'Tu', carte: ['B1'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Si danno tutte le carte, lo stesso numero a testa.' },
      { ico: 'carte', testo: 'Chi ha il seme deve rispondere. Non c’è briscola.' },
      { ico: 'prese', testo: 'Prende la carta più alta del primo seme.' },
      { ico: 'punti', testo: 'Ognuno prende i punti delle sue prese.' },
      { ico: 'traguardo', testo: 'Chi arriva a 31 esce. Vince chi ha meno punti.' },
    ],
    punti: [{ voci: [
      { carte: ['B1'], nome: 'Asso di bastoni', valore: '11' }, { carte: ['S1'], nome: 'Gli altri assi', valore: '1' },
      { carte: ['S3', 'S2', 'S10'], nome: 'Tre, due e figure', valore: '1/3' },
    ] }],
    puntiNota: 'In una smazzata ci sono 21 punti.',
    passi: [
      'Si danno tutte le carte, lo stesso numero a testa. Non c’è briscola: prende la carta più alta del seme giocato per primo.',
      'Si deve rispondere al seme. Chi non ce l’ha gioca la carta che vuole e si libera delle carte che valgono.',
      'Ognuno prende i punti delle sue prese; chi prende l’ultima mano prende quelli che mancano a 21. Chi arriva a 31 esce, e vince chi ha meno punti.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Si usa il mazzo da 40 carte. Possono giocare da 3 a 8 persone, ognuna per sé.',
        'Tutti devono avere lo stesso numero di carte: in 3 si scarta un 4, in 6 i quattro 4.',
        'In 7 si scartano i quattro 4 e un 5. Le carte scartate si vedono sul tavolo.',
        'Così ognuno ha 13 carte se si gioca in 3, 10 in 4, 8 in 5, 6 in 6, 5 in 7 o in 8.',
        'Comincia chi viene dopo il mazziere.',
      ] },
      { titolo: 'Chi prende', punti: [
        'Non c’è briscola.',
        'Chi ha il seme giocato per primo deve rispondere, anche se così prende punti.',
        'Chi non ce l’ha gioca la carta che vuole, ma non prende.',
        'Prende la carta più alta del seme giocato per primo. Chi prende gioca per primo nella presa successiva.',
        'Durante il gioco non si guardano e non si contano le prese.',
      ], esempio: {
        testo: 'Anna gioca il tre di coppe. Tu non hai coppe e giochi l’asso di bastoni: lo prende Anna, con i suoi 11 punti.',
        carte: [{ chi: 'Anna', carte: ['C3'] }, { chi: 'Tu', carte: ['B1'] }],
      } },
      { titolo: 'Il conto', punti: [
        'L’asso di bastoni vale 11 punti, gli altri assi 1. Tre, due, re, cavallo e fante valgono un terzo di punto ciascuno.',
        'A fine smazzata ognuno conta i suoi punti senza i terzi: con 3 punti e un terzo se ne contano 3.',
        'Chi ha preso l’ultima mano prende i punti che mancano a 21.',
      ] },
      { titolo: 'La sola', punti: [
        'Chi prende tutti e 21 i punti fa la **sola**.',
        'Se aveva già 21 punti o più, sceglie: toglie 21 punti dai suoi, oppure ognuno degli altri ne prende 21.',
        'Se ne aveva meno di 21, ognuno degli altri prende 21 punti.',
      ] },
      { titolo: 'Fine', punti: [
        'Chi arriva a 31 punti o li supera esce dal gioco. Gli altri continuano e le carte si dividono fra chi resta.',
        'Quando restano in due, vince chi ha meno punti.',
      ] },
    ],
    carte: 'Dalla più forte: tre, due, asso, re, cavallo, fante, 7, 6, 5, 4.',
    parole: [
      ['Sola', 'prendere tutti i punti della smazzata.'],
      ['Ultima mano', 'l’ultima presa della smazzata.'],
    ],
    fonti: [WP('Traversone_(gioco)', 'Traversone'), WP('Sola_(traversone)', 'Sola'), PG('tressette/ciapano.html', 'Ciapanò, Traversone')],
  },

  solitario: {
    chiave: 'In una colonna vuota va solo un re.',
    esempio: { riga: 'Il 6 di cuori va sul 7 di picche.',
      carte: [{ chi: 'Sposti', carte: ['H6'] }, { chi: 'Sopra', carte: ['P7'] }] },
    breve: [
      { ico: 'mazziere', testo: 'Ci sono sette colonne: in ognuna solo l’ultima carta è scoperta.' },
      { ico: 'carte', testo: 'Nelle colonne si scende di uno, alternando rosso e nero.' },
      { ico: 'mazzo', testo: 'Si girano le carte del tallone e si gioca quella in cima.' },
      { ico: 'prese', testo: 'Le basi salgono dall’asso al re, seme per seme.' },
      { ico: 'traguardo', testo: 'Il solitario riesce quando tutte le 52 carte sono sulle basi.' },
    ],
    passi: [
      'Ci sono 7 colonne da 1 a 7 carte, con l’ultima di ognuna scoperta. Le altre 24 carte sono il tallone.',
      'Si spostano le carte scoperte: nelle colonne si scende di uno alternando rosso e nero. Dal tallone si girano altre carte.',
      'Si porta ogni seme sulla sua base, dall’asso al re. Il solitario riesce quando le basi hanno tutte le 52 carte.',
    ],
    sezioni: [
      { titolo: 'Preparazione', punti: [
        'Si gioca da soli, con un mazzo francese da 52 carte.',
        'Ci sono 7 colonne: la prima ha 1 carta, la seconda 2, fino alla settima che ne ha 7.',
        'In ogni colonna solo l’ultima carta è scoperta.',
        'Le 24 carte rimaste sono il tallone, coperto.',
      ] },
      { titolo: 'Le colonne', punti: [
        'Su una carta scoperta va la carta che vale uno in meno, dell’altro colore: un 6 rosso su un 7 nero.',
        'Si può spostare una fila di carte scoperte, tutta o solo la parte di sotto.',
        'Quando in cima a una colonna resta una carta coperta, si scopre.',
        'In una colonna vuota va solo un re, anche con la sua fila.',
      ], esempio: {
        testo: 'Il 6 di cuori va sul 7 di picche: uno in meno, rosso su nero.',
        carte: [{ chi: 'Sposti', carte: ['H6'] }, { chi: 'Sopra', carte: ['P7'] }],
      } },
      { titolo: 'Il tallone', punti: [
        'Si gira una carta del tallone sul pozzo. Si può giocare solo la carta in cima al pozzo.',
        'Finito il tallone, si rigira il pozzo senza mescolare e si ricomincia.',
      ] },
      { titolo: 'Le basi', punti: [
        'Le basi sono quattro, una per seme. Cominciano dall’asso e salgono fino al re.',
        'La carta in cima a una base può tornare su una colonna.',
      ] },
      { titolo: 'Fine', punti: [
        'Il solitario riesce quando tutte le 52 carte sono sulle basi.',
        'Non tutti i solitari riescono. Se non ci sono più mosse, si chiude la partita.',
      ] },
    ],
    parole: [
      ['Tallone', 'le carte coperte da girare.'],
      ['Pozzo', 'le carte girate dal tallone, scoperte: giochi quella in cima.'],
      ['Base', 'la pila di un seme, dall’asso al re.'],
    ],
    fonti: [{ nome: 'Wikipedia in inglese · Klondike (solitaire)', url: 'https://en.wikipedia.org/wiki/Klondike_(solitaire)' }],
  },
});

export const guida = (id) => GUIDE[id] || null;
