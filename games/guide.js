// Regole dei giochi per le persone: «Come si gioca» in 3 passi, «In breve» (le regole in un minuto), punti e fine,
// le carte, parole del gioco, fonti. Mostrate nella scheda (#/gioco/<id>), nella pagina delle regole
// (#/gioco/<id>/regole) e nel foglio delle regole al tavolo. La frase breve è `tagline` in games/catalog.js.
//
// Da dove vengono i testi (niente regole inventate):
// - passi e «da sapere»: docs/gaming-hub/redesign/04-architettura-navigazione.md §4.3, controllati su games/<id>/rules.js;
// - «in breve»: 02-benchmark-regole.md §3.x («Regole in un minuto», come le fa Tavolata), con le correzioni della
//   direzione creativa (00 §5.5, §7): Burraco con il semipulito di base (FIBur art. 13 e 18), Scopone «10 a testa,
//   tavola vuota (scopone scientifico)», gettoni senza valore dove la tradizione usa una posta;
// - fonti: 02-benchmark-regole.md §1.1 (lette il 04/12/2026) e le ricerche in docs/gaming-hub/ricerca/.
// Le varianti in uso al tavolo NON stanno qui: si leggono da rules.options (label, names, help) e dallo stato del tavolo.
// Nei testi mai parole di denaro: solo «gettoni» senza valore (CLAUDE.md, 00-direzione-creativa.md §4.5).

const PG = (pagina, titolo) => ({ nome: `pagat.com · ${titolo}`, url: `https://www.pagat.com/${pagina}` });
const WP = (voce, titolo = voce.replace(/_/g, ' ')) => ({ nome: `Wikipedia · ${titolo}`, url: `https://it.wikipedia.org/wiki/${voce}` });

export const GUIDE = Object.freeze({
  briscola: {
    passi: [
      'Ricevi tre carte. La carta scoperta sotto il mazzo decide la briscola, il seme che batte tutti gli altri.',
      'A turno ognuno gioca una carta: prende la briscola più alta, altrimenti la carta più alta del seme di chi ha cominciato. Non c’è obbligo di rispondere al seme.',
      'Chi prende pesca per primo e gioca per primo. Finite le carte si contano i punti: vince chi supera 60.',
    ],
    inBreve: [
      'Si gioca con 40 carte: in due, in tre (si toglie un due) o in quattro a coppie, con il compagno di fronte.',
      'Ognuno ha tre carte. La carta scoperta sotto il mazzo dice il seme di briscola: è l’ultima che si pesca.',
      'A turno ognuno gioca una carta, senza obbligo di rispondere al seme.',
      'Prende la briscola più alta; senza briscole, la carta più alta del seme giocato per primo.',
      'Chi prende pesca per primo e comincia la mano dopo.',
      'In quattro, finito il mazzo, i compagni vedono le carte l’uno dell’altro.',
    ],
    carte: 'Dalla più forte: asso, tre, re, cavallo, fante, 7, 6, 5, 4, 2.',
    punti: [
      'Punti: asso 11, tre 10, re 4, cavallo 3, fante 2; le altre zero. In tutto 120.',
      'Si gioca una smazzata: vince chi fa più di 60 punti. 60 a 60 è patta.',
      'In quattro si contano i punti della coppia; in tre ognuno gioca per sé.',
    ],
    parole: [
      ['Briscola', 'il seme che batte tutti gli altri.'],
      ['Carico', 'asso o tre, le carte che valgono di più.'],
      ['Liscio', 'una carta che vale zero punti.'],
    ],
    fonti: [PG('aceten/briscola.html', 'Briscola'), WP('Briscola'), { nome: 'Briscola Più · regole', url: 'https://www.briscolapiu.it/regole-del-gioco-della-briscola' }],
  },

  scopa: {
    passi: [
      'Ricevi tre carte; quattro sono scoperte in tavola. Quando le finite, se ne danno altre tre.',
      'Gioca una carta: prendi la carta di pari valore oppure, se non c’è, più carte che sommate fanno il suo valore (fante 8, cavallo 9, re 10). Se puoi prendere, devi prendere. Se svuoti la tavola fai scopa.',
      'Finito il mazzo, punti a chi ha più carte, più denari, il settebello e la primiera, più uno per ogni scopa. Si gioca fino a 11.',
    ],
    inBreve: [
      '40 carte, in due, in tre ognuno per sé o in quattro a coppie. Tre carte a testa e quattro scoperte in tavola.',
      'Al tuo turno giochi una carta: prende la carta di pari valore oppure carte che sommate fanno il suo valore. Se può prendere, deve prendere.',
      'Se in tavola c’è la carta uguale si prende quella, non la somma. Tra somme diverse scegli tu.',
      'Se svuoti la tavola fai scopa: 1 punto, ma non con l’ultima carta. Le carte rimaste vanno a chi ha preso per ultimo.',
      'Se all’inizio ci sono tre o quattro re in tavola, si ridanno le carte.',
    ],
    carte: 'Valori per prendere: dall’asso (1) al 7 il loro numero, fante 8, cavallo 9, re 10.',
    punti: [
      'A fine smazzata: un punto per le carte, i denari, il settebello e la primiera; in parità il punto non va a nessuno. Più un punto per ogni scopa.',
      'Vince chi arriva a 11 con più punti degli altri; se sono pari si gioca un’altra smazzata.',
    ],
    parole: [
      ['Settebello', 'il sette di denari: vale un punto da solo.'],
      ['Primiera', 'il punto di chi ha le carte migliori, una per seme (contano soprattutto i sette).'],
      ['Scopa', 'prendere tutte le carte in tavola.'],
    ],
    fonti: [PG('fishing/scopa.html', 'Scopa'), WP('Scopa_(gioco)', 'Scopa'), { nome: 'Scopa Più · regole', url: 'https://www.scopapiu.it/regole-del-gioco-scopa' }],
  },

  burraco: {
    passi: [
      'Si gioca con due mazzi francesi e quattro jolly. Ricevi 11 carte; da parte ci sono due pozzetti da 11 carte.',
      'Al tuo turno: pesca dal tallone oppure prendi tutti gli scarti; cala scale (stesso seme, in fila) o tris (stesso valore) di almeno tre carte, o attacca carte ai giochi tuoi o della tua coppia; poi scarta una carta. Jolly e due fanno da matta, una per gioco.',
      'Chi finisce le carte prende il pozzetto e continua. Per chiudere servono il pozzetto, almeno un burraco (un gioco di sette carte) e uno scarto finale. Si gioca fino a 1005 punti.',
    ],
    inBreve: [
      'In due, oppure in quattro a coppie; 108 carte (due mazzi francesi e 4 jolly). 11 carte a testa e due pozzetti da 11.',
      'Al tuo turno peschi una carta dal tallone oppure raccogli tutto il monte degli scarti; poi cali o attacchi; alla fine scarti una carta.',
      'Si calano scale dello stesso seme o gruppi dello stesso valore, da 3 carte in su, con al massimo una matta (jolly o 2).',
      'Chi finisce le carte prende il pozzetto (uno per coppia).',
      'Un gioco di 7 carte o più è un burraco: pulito (senza matte) 200 punti, semipulito 150, sporco (con la matta) 100.',
      'Per chiudere servono il pozzetto e almeno un burraco; si chiude scartando l’ultima carta, che non può essere una matta.',
    ],
    carte: 'Valori: jolly 30, due 20, asso 15, dal re all’otto 10, dal sette al tre 5.',
    punti: [
      'Burraco pulito (senza matte) 200; semipulito (con la matta, ma con almeno sette carte di fila senza matta) 150; sporco 100. Chiusura 100.',
      'Si contano le carte calate e i premi, meno le carte rimaste in mano; chi non ha preso il pozzetto perde 100 punti.',
      'Vince chi arriva a 1005.',
    ],
    parole: [
      ['Pozzetto', 'le 11 carte da parte che prende chi finisce la mano.'],
      ['Matta', 'jolly o due che prende il posto di un’altra carta.'],
      ['Burraco', 'un gioco di almeno sette carte.'],
    ],
    fonti: [{ nome: 'Codice di gara F.I.Bur. 2019 (art. 13 e 18)', url: 'https://www.burraconetwork.com/file/fibur/upload_documenti/MVA4bGMxdFhcPjpcYHVHOzcoRV4I.pdf' },
      PG('rummy/burraco.html', 'Burraco'), WP('Burraco'), { nome: 'Burraco Più · regole', url: 'https://www.burracopiu.it/regole-del-gioco-del-burraco' }],
  },

  'scala-40': {
    passi: [
      'Si gioca con due mazzi francesi e quattro jolly. Ricevi 13 carte.',
      'Al tuo turno pesca dal tallone, cala o attacca, poi scarta. La prima volta devi aprire: calare giochi che valgono almeno 40 punti (scale dello stesso seme in fila, oppure tre o quattro carte dello stesso valore e di semi diversi). Dopo puoi attaccare ai giochi di tutti.',
      'Chi scarta l’ultima carta chiude; gli altri contano le carte che hanno in mano. A 101 punti sei fuori: vince l’ultimo rimasto.',
    ],
    inBreve: [
      'Da 2 a 6, ognuno per sé; 108 carte, 13 a testa.',
      'Al tuo turno peschi dal tallone; se hai già aperto puoi prendere l’ultimo scarto, ma devi usarlo subito. Poi cali e scarti.',
      'Giochi: scale dello stesso seme da 3 carte, oppure 3 o 4 carte dello stesso valore e di semi diversi; un jolly al massimo per gioco.',
      'La prima volta devi calare giochi che valgono almeno 40 punti. Dopo puoi attaccare ai giochi di tutti e prendere i jolly sostituendoli con la carta vera.',
      'Non puoi scartare una carta che si attacca a un gioco in tavola, salvo per chiudere (in due sì, dopo aver aperto). Chi scarta l’ultima carta chiude (non al primo giro).',
    ],
    carte: 'Valori per aprire: figure 10, asso 1 o 11, le altre il loro numero; il jolly vale la carta che sostituisce.',
    punti: [
      'A fine mano gli altri contano le carte in mano: jolly 25, asso 11, figure 10, le altre il loro numero.',
      'Chi arriva a 101 è fuori. Vince l’ultimo rimasto.',
    ],
    parole: [
      ['Aprire', 'calare per la prima volta giochi da almeno 40 punti.'],
      ['Attaccare', 'aggiungere carte a un gioco già calato.'],
      ['Pozzo', 'l’ultima carta scartata, che si prende solo dopo aver aperto.'],
    ],
    fonti: [{ nome: 'F.I.S.C.A. · regolamento della Scala 40', url: 'https://www.fisca.it/regolamento_scala.html' }, PG('rummy/scala40.html', 'Scala 40'), WP('Scala_40'),
      { nome: 'Scala 40 Più · regole', url: 'https://www.scala40piu.it/regole-del-gioco-di-scala-40' }],
  },

  tressette: {
    passi: [
      'Ricevi dieci carte. Non c’è briscola: prende la carta più alta del seme di chi apre. Dalla più forte: tre, due, asso, re, cavallo, fante, 7, 6, 5, 4.',
      'Devi rispondere al seme; se non ce l’hai giochi quello che vuoi, ma non prendi. In due, dopo ogni presa si pesca dal monte; in quattro chi apre può fare un segnale al compagno: busso, striscio o volo.',
      'Contano l’asso (un punto), tre, due e figure (un terzo ciascuno) e l’ultima presa (un punto). Le accuse danno punti in più. Si gioca fino a 31.',
    ],
    inBreve: [
      '40 carte. In quattro a coppie fisse, 10 carte a testa; in due, 10 a testa e un monte da cui si pesca dopo ogni presa.',
      'Comincia chi segue il mazziere. Si risponde al seme; chi non ce l’ha gioca quello che vuole ma non prende.',
      'Non c’è briscola: prende la carta più alta del seme giocato per primo.',
      'Accuse alla prima presa, segnate dal tavolo: tre assi, tre due o tre tre (3 punti; tutti e quattro 4 punti) e la napoletana (asso, due e tre dello stesso seme, 3 punti).',
      'In quattro chi esce può dire «busso», «striscio» o «volo».',
    ],
    carte: 'Dalla più forte: tre, due, asso, re, cavallo, fante, 7, 6, 5, 4.',
    punti: [
      'Asso un punto; tre, due e figure un terzo; l’ultima presa un punto. A smazzata ci sono 11 punti: i terzi che avanzano non si contano.',
      'Le accuse si segnano da sole, se non si cambia la regola.',
      'Vince chi arriva a 31.',
    ],
    parole: [
      ['Busso', 'chiedo al compagno di prendere con la sua carta migliore.'],
      ['Striscio', 'ho altre carte di questo seme.'],
      ['Volo', 'è la mia ultima carta di questo seme.'],
      ['Napoletana', 'asso, due e tre dello stesso seme.'],
    ],
    fonti: [PG('tressette/tressette.html', 'Tressette'), WP('Tressette'), { nome: 'Tressette Più · regole', url: 'https://www.tressettepiu.it/regole-del-gioco-tressette' }],
  },

  scopone: {
    passi: [
      'Siete in quattro, due coppie: il compagno sta di fronte. Si danno subito dieci carte a testa e la tavola è vuota.',
      'Si prende come nella scopa: la carta uguale o la somma, e se puoi prendere devi farlo. Non si pesca più: conta la memoria, le prese restano coperte.',
      'A fine smazzata: carte, denari, settebello, primiera e scope. Vince la prima coppia che arriva a 11.',
    ],
    inBreve: [
      'Quattro giocatori a coppie fisse, il compagno di fronte.',
      'Di solito «10 a testa, tavola vuota (scopone scientifico)». Si può scegliere anche «9 a testa e 4 in tavola».',
      'Si prende come nella scopa: la carta uguale, altrimenti la somma. La carta uguale ha la precedenza e la presa è obbligatoria.',
      'Chi svuota la tavola fa scopa (1 punto), ma non con l’ultima carta. Le carte rimaste vanno a chi ha preso per ultimo.',
      'Le prese restano coperte: conta la memoria.',
    ],
    carte: 'Valori per prendere: dall’asso (1) al 7 il loro numero, fante 8, cavallo 9, re 10.',
    punti: [
      'A fine smazzata: carte, denari, settebello, primiera e scope.',
      'Vince la coppia che arriva a 11 con più punti; in parità si gioca ancora.',
    ],
    parole: [
      ['Scopone scientifico', '10 carte a testa e la tavola vuota.'],
      ['Settebello', 'il sette di denari.'],
      ['Re bello, napola, napoleone', 'premi in più che si possono scegliere prima del via.'],
    ],
    fonti: [PG('fishing/scopone.html', 'Scopone'), WP('Scopone'), { nome: 'Scopone Più · regole', url: 'https://www.scoponepiu.it/regole-del-gioco-scopone' }],
  },

  rubamazzo: {
    passi: [
      'Ricevi tre carte; quattro sono scoperte in tavola. Quando le finite, se ne danno altre tre.',
      'Gioca una carta: prendi dalla tavola una carta dello stesso valore (non si prende per somma), oppure ruba tutto il mazzetto di un altro se in cima c’è una carta uguale alla tua. Se puoi prendere dalla tavola, devi prendere.',
      'Quando le carte finiscono, quelle rimaste vanno a chi ha preso per ultimo. Vince chi ha più carte.',
    ],
    inBreve: [
      'Da 2 a 4, ognuno per sé. Tre carte a testa e quattro scoperte in tavola.',
      'Giochi una carta: se in tavola c’è una carta di pari valore la prendi, ed è obbligatorio. Non si prende per somma.',
      'Le prese formano il tuo mazzetto, con la carta giocata scoperta in cima.',
      'Se la tua carta è uguale alla cima del mazzetto di un avversario, puoi rubargli tutto il mazzetto.',
    ],
    carte: 'Conta solo il valore: un 5 prende un 5, un re prende un re. Il seme non conta.',
    punti: [
      'Di ogni mazzetto si vede solo la carta in cima.',
      'Si gioca una sola smazzata: vince chi ha più carte.',
    ],
    parole: [
      ['Mazzetto', 'le carte prese da un giocatore, con l’ultima scoperta in cima.'],
      ['Rubare', 'prendere tutto il mazzetto di un altro con la carta uguale alla sua cima.'],
    ],
    fonti: [PG('fishing/bundle.html', 'Stealing Bundles (Rubamazzo)'), WP('Rubamazzetto'), { nome: 'Rubamazzo Più · regole', url: 'https://www.rubamazzopiu.it/regole-del-gioco-rubamazzetto' }],
  },

  tombola: {
    passi: [
      'Ognuno riceve le sue cartelle sul telefono (due, se non si cambia la regola). Il capotavola tiene il banco ed estrae i numeri, dall’1 al 90.',
      'I numeri usciti si segnano da soli sulle cartelle e sul tabellone della TV.',
      'I premi vanno in ordine: ambo, terno, quaterna e cinquina sulla stessa riga, poi tombola con tutta la cartella. Chi lo fa per primo lo prende; se si fa insieme, si divide.',
    ],
    inBreve: [
      'Da 2 a 30 giocatori; ognuno ha due cartelle da 15 numeri su tre righe.',
      'Chi tiene il banco (il capotavola, che ha anche lui le cartelle) estrae i numeri da 1 a 90; gli altri li seguono.',
      'Premi, in ordine: ambo, terno, quaterna e cinquina (numeri sulla stessa riga), poi tombola (tutta la cartella).',
      'Ogni premio va al primo che lo fa; se lo fanno in più con lo stesso numero, lo dividono.',
      'Il tabellone serve solo a vedere i numeri usciti: non gioca.',
    ],
    carte: 'Ogni cartella ha tre righe e quindici numeri, cinque per riga.',
    punti: [
      'I premi sono solo onori: nessun valore.',
      'La partita finisce con la tombola; con il tombolino si continua per una seconda tombola.',
    ],
    parole: [
      ['Ambo, terno, quaterna, cinquina', 'due, tre, quattro o cinque numeri usciti sulla stessa riga.'],
      ['Tombola', 'tutti i quindici numeri di una cartella.'],
      ['Tombolino', 'la seconda tombola, se si sceglie di continuare.'],
    ],
    fonti: [WP('Tombola')],
  },

  cucu: {
    passi: [
      'Ognuno riceve una carta coperta. Il re è la più alta, l’asso la più bassa; il seme non conta.',
      'A turno tieni la tua carta o scambiala con quella di chi viene dopo di te. Se lui ha un re dice «cucù!» e lo scambio non si fa. Il mazziere, per ultimo, può cambiare la sua con una carta del mazzo.',
      'Si scoprono le carte: chi ha la più bassa perde una vita. Chi resta senza vite esce; vince l’ultimo rimasto.',
    ],
    inBreve: [
      'Da 3 a 20 giocatori, mazzo da 40; una carta coperta a testa e tre vite.',
      'A turno tieni la tua carta o la scambi con chi viene dopo di te. Chi ha un re dice «cucù» e non scambia.',
      'Il mazziere gioca per ultimo: tiene la sua carta o ne prende una dal mazzo (se è un re, tiene la sua).',
      'Si scoprono tutte le carte: chi ha la più bassa perde una vita; se sono più d’uno, la perdono tutti.',
      'Se tutti quelli rimasti perderebbero l’ultima vita insieme, si rigioca la mano.',
    ],
    carte: 'Dalla più bassa: asso, 2, 3, 4, 5, 6, 7, fante, cavallo, re. Il seme non conta.',
    punti: [
      'Chi resta senza vite esce; vince l’ultimo rimasto.',
      'Le vite sono segnalini senza valore.',
    ],
    parole: [
      ['Cucù', 'quello che dice chi ha il re: lo scambio non si fa.'],
      ['Mazziere', 'chi dà le carte e gioca per ultimo.'],
    ],
    fonti: [PG('cuckoo/cuckoo.html', 'Cuckoo (Cucù)'), WP('Cucù_(gioco_di_carte)', 'Cucù')],
  },

  'sette-e-mezzo': {
    passi: [
      'Ognuno riceve una carta coperta e mette in gioco un gettone. L’asso vale 1, dal 2 al 7 il loro numero, le figure mezzo punto; il re di denari è la matta.',
      'A turno chiedi carta o stai: avvicinati a sette e mezzo senza superarlo. Se lo superi hai sballato e il gettone va al banco.',
      'Alla fine gioca il banco: chi ha più punti del banco riceve un gettone, chi ne ha uguali o meno lo cede. Dopo dieci mani vince chi ha più gettoni.',
    ],
    inBreve: [
      'Da 2 a 12 giocatori; uno tiene il banco e ognuno gioca contro di lui.',
      'Asso 1 punto, dal 2 al 7 il loro numero, figure mezzo punto. Il re di denari è la matta: vale quanto ti conviene.',
      'Ognuno riceve una carta coperta e mette in gioco un gettone, senza alcun valore.',
      'A turno chiedi carta (arriva scoperta) o stai. Se superi sette e mezzo sballi e perdi il gettone.',
      'Il banco gioca per ultimo. Se sballa, dà un gettone a chi è rimasto in gioco; se no prende il gettone di chi ha punti uguali o meno e ne dà uno a chi ha di più.',
      'Sette e mezzo con due carte (un sette e una figura) è «reale»: vale doppio e fa passare il banco.',
    ],
    carte: 'Asso 1, dal 2 al 7 il loro numero, fante, cavallo e re mezzo punto. Il re di denari è la matta.',
    punti: [
      'Il primo banco è il capotavola.',
      'Si giocano 10 mani; vince chi ha più gettoni. Chi finisce i gettoni guarda la partita.',
      'I gettoni sono di gioco: non si comprano e non si vincono.',
    ],
    parole: [
      ['Sballare', 'superare sette e mezzo.'],
      ['Banco', 'chi gioca per ultimo contro tutti gli altri.'],
      ['Matta', 'il re di denari, che vale quanto ti conviene.'],
    ],
    fonti: [PG('banking/sette_e_mezzo.html', 'Sette e mezzo'), WP('Sette_e_mezzo')],
  },

  'mercante-in-rete': {
    passi: [
      'Ognuno riceve alcune carte figura e dei gettoni senza valore; una parte va nei premi. Il mercante è il capotavola e gioca anche lui.',
      'Il mercante mette all’asta le carte avanzate: offri 1, 2 o 5 gettoni in più; lui aggiudica. Poi scopre le sue carte una alla volta: chi ha la figura uguale la perde. Intanto ognuno può vendere e comprare carte dagli altri.',
      'Alla fine si scoprono le carte premio, dalla più piccola alla più ricca: chi ha la figura uguale prende quel premio. Vince chi ha più gettoni.',
    ],
    inBreve: [
      'Da 3 a 20 giocatori; due mazzi uguali di 40 figure.',
      'Ognuno mette 5 gettoni nei premi e riceve lo stesso numero di carte, che tiene scoperte.',
      'Le carte avanzate si vendono all’asta in lotti da 1 a 3; si rilancia di 1, 2 o 5 gettoni. Quello che si offre va nei premi.',
      'Dal secondo mazzo si mettono da parte, coperte, 3 carte premio.',
      'Il mercante scopre una alla volta le altre carte: chi ha la figura uguale la perde. Durante la scoperta si possono vendere le proprie carte agli altri.',
      'Alla fine si scoprono le carte premio, dalla più piccola alla più ricca: chi ha la gemella prende il premio.',
    ],
    carte: 'Due mazzi uguali di 40 figure disegnate da Tavolata: uno per i giocatori, uno per il mercante.',
    punti: [
      'Le carte di tutti sono scoperte: si vedono anche sulla TV.',
      'Vince chi alla fine ha più gettoni. I gettoni sono di gioco: non si comprano e non si vincono.',
    ],
    parole: [
      ['Mercante', 'chi scopre le carte e batte l’asta: il capotavola.'],
      ['Carte premio', 'le carte coperte che alla fine danno i premi.'],
    ],
    fonti: [WP('Mercante_in_fiera', 'Mercante in fiera'), { nome: 'Studentville · Mercante in fiera', url: 'https://www.studentville.it/guide/mercante-in-fiera-regole-del-gioco/' }],
  },
});

export const guida = (id) => GUIDE[id] || null;
