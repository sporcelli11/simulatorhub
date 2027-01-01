// «Fai un giro di prova»: i passi guidati di ogni gioco (apps/hub/src/prova.js li fa girare sopra il gioco vero, su
// un tavolo che vive solo nella pagina). Ogni giro comincia sempre dalle stesse carte (seme), con i computer agli altri
// posti. Le frasi dicono solo regole che il motore applica davvero: la mossa del passo è scelta tra le mosse valide
// (st.legal) e quello che succede dopo si legge dallo stato (st.view). Poche parole (skill scrittura-desco).
// Forma di un passo: apps/hub/src/prova.js. Prove: test/hub/prova.test.mjs (ogni giro fino in fondo, in node) e
// tools/e2e/hub-prova.mjs (nel browser: ogni punto acceso c'è e si tocca).
import { cardName, suitOf, rankOf, IT_SUIT_NAMES } from '../packages/engine/src/cards.js';
import { nomeFigura, nomeInFrase } from './mercante-in-rete/figure.js';

const altri = (st) => st.table.members.filter((m) => m.id !== st.me?.id);
const nomeDi = (st, seat) => { const m = st.table.members.find((x) => x.seat === seat); return m?.id === st.me?.id ? 'tu' : m?.name || 'il computer'; };
const primo = (st) => altri(st)[0]?.name || 'Il computer';
const mosse = (st, tipo) => (st.legal || []).filter((a) => a.type === tipo);
const Maiuscola = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const MANO = '.tel-mano .mano';
/** Il nome di una carta con l'articolo: «il sette di denari», «l’asso di coppe», «la donna di cuori». */
const la = (c) => { const n = cardName(String(c).split('#')[0]); return n.startsWith('asso') ? `l’${n}` : n.startsWith('donna') ? `la ${n}` : `il ${n}`; };

// ---- Briscola: una presa ----
const PUNTI_BRISCOLA = { 1: 11, 3: 10, 10: 4, 9: 3, 8: 2 };
const briscola = {
  posti: 2, seme: 'briscola-6',
  passi: [
    { dice: (st) => `La carta sotto il mazzo indica la briscola: ${IT_SUIT_NAMES[suitOf(st.view.briscola)]}. Batte gli altri semi.`, mostra: '.bt-mazzo' },
    { dice: 'Hai 3 carte e ne giochi una per volta.', mostra: MANO },
    { dice: (st, a) => `Gioca ${la(a.card)}.`,
      // la carta che vale meno e non è briscola: si impara a non sprecare i carichi
      mossa: (st) => mosse(st, 'gioca').slice().sort((x, y) => (suitOf(x.card) === suitOf(st.view.briscola)) - (suitOf(y.card) === suitOf(st.view.briscola)) || (PUNTI_BRISCOLA[rankOf(x.card)] || 0) - (PUNTI_BRISCOLA[rankOf(y.card)] || 0) || rankOf(x.card) - rankOf(y.card))[0] || null },
    { dice: (st) => `${primo(st)} risponde con la carta che vuole.`, aspetta: true },
    { dice: (st) => { const t = st.view.lastTrick; if (!t) return 'La presa è finita.'; const chi = nomeDi(st, t.winner); const pt = t.cards.reduce((s, c) => s + (PUNTI_BRISCOLA[rankOf(c.card || c)] || 0), 0); return `${chi === 'tu' ? 'Hai preso tu' : `Ha preso ${chi}`}: ${t.cards.length} carte che valgono ${pt} punti. Chi prende pesca e gioca per primo.`; }, mostra: '.tel-conti' },
    { dice: 'Si continua così fino all’ultima carta. Vince chi fa più di 60 punti su 120.', fine: true },
  ],
};


// ---- Scopa, Scopone, Rubamazzo: una carta, una presa ----
const VALE = ['', 'asso', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'fante', 'cavallo', 're'];
const elenco = (carte) => carte.map(la).join(' e ');
/** La mossa da insegnare: una presa se c'è (la più semplice), altrimenti la carta più bassa lasciata in tavola. */
const presaOCarta = (st) => {
  const m = mosse(st, 'gioca');
  const prese = m.filter((a) => a.take?.length && !a.ruba).sort((x, y) => x.take.length - y.take.length);
  return prese[0] || m.filter((a) => !a.take?.length && a.ruba == null).sort((x, y) => rankOf(x.card) - rankOf(y.card))[0] || m[0] || null;
};
const dicePresa = (st, a) => (a.take?.length
  ? `Con ${la(a.card)} prendi ${elenco(a.take)}.`
  : `Con queste carte non prendi niente: lascia in tavola ${la(a.card)}.`);
const diceUltima = (st) => {
  const l = st.view.last; if (!l) return 'Tocca di nuovo a te.';
  const chi = nomeDi(st, l.seat);
  if (l.take?.length) return `${Maiuscola(chi)} ${chi === 'tu' ? 'hai' : 'ha'} preso ${elenco(l.take)} con ${la(l.card)}.`;
  return `${Maiuscola(chi)} ${chi === 'tu' ? 'hai' : 'ha'} lasciato in tavola ${la(l.card)}.`;
};
const scopa = {
  posti: 2, seme: 'scopa-2',
  passi: [
    { dice: 'In tavola ci sono 4 carte scoperte.', mostra: '.sc-tavola' },
    { dice: 'Hai 3 carte. Con una carta prendi quella uguale, oppure più carte che sommate fanno il suo valore.', mostra: MANO },
    { dice: dicePresa, mossa: presaOCarta },
    { dice: (st) => `Ora gioca ${primo(st)}.`, aspetta: true },
    { dice: (st) => `${diceUltima(st)} Chi svuota la tavola fa scopa: 1 punto.`, mostra: '.sc-tavola' },
    { dice: dicePresa, mossa: presaOCarta },
    { dice: (st) => `Quando finisce il mazzo si contano le carte, i denari, il settebello, la primiera e le scope. Vince chi arriva a ${st.view.target}.`, fine: true },
  ],
};
const scopone = {
  posti: 4, seme: 'scopone-1',
  passi: [
    { dice: (st) => `Giochi in coppia con ${nomeDi(st, 2)}, seduto di fronte.`, mostra: '.sn-posto.p-alto' },
    { dice: 'Hai 10 carte e la tavola è vuota. Non si pesca.', mostra: MANO },
    { dice: dicePresa, mossa: presaOCarta },
    { dice: 'Giocano gli altri tre.', aspetta: true },
    { dice: (st) => `${diceUltima(st)} Si prende come nella Scopa: la carta uguale o la somma.`, mostra: '.sn-tavola' },
    { dice: dicePresa, mossa: presaOCarta },
    { dice: (st) => `A fine smazzata le coppie contano carte, denari, settebello, primiera e scope. Vince la coppia che arriva a ${st.view.target}.`, fine: true },
  ],
};
const rubamazzo = {
  posti: 2, seme: 'rubamazzo-45',
  passi: [
    { dice: 'In tavola ci sono 4 carte scoperte.', mostra: '.rm-tavola' },
    { dice: 'Hai 3 carte. Prendi solo la carta uguale alla tua.', mostra: MANO },
    { dice: (st, a) => (a.take?.length ? `Con ${la(a.card)} prendi ${elenco(a.take)}.` : `Non hai carte uguali a quelle in tavola: lascia ${la(a.card)}.`), mossa: presaOCarta },
    { dice: (st) => `Ora gioca ${primo(st)}.`, aspetta: true },
    { dice: (st) => { const l = st.view.last, chi = l ? nomeDi(st, l.seat) : ''; return l?.stolen ? `${Maiuscola(chi)} ti ha rubato il mazzetto: aveva una carta uguale a quella in cima.` : 'Le carte che prendi vanno nel tuo mazzetto, scoperte. Se hai una carta uguale a quella in cima al mazzetto di un altro giocatore, glielo puoi rubare.'; }, mostra: '.rm-posto.p-alto' },
    { dice: (st, a) => (a.ruba != null ? `Hai una carta uguale a quella in cima al mazzetto di ${nomeDi(st, a.ruba)}: rubalo.` : a.take?.length ? `Con ${la(a.card)} prendi ${elenco(a.take)}.` : `Lascia in tavola ${la(a.card)}.`),
      mossa: (st) => mosse(st, 'gioca').find((a) => a.ruba != null) || presaOCarta(st) },
    { dice: 'Quando finiscono le carte, vince chi ne ha di più nel mazzetto.', fine: true },
  ],
};

// ---- Tressette: una presa ----
const PUNTI_TRESSETTE = 'L’asso vale 1 punto. Il tre, il due e le figure valgono un terzo.';
const tressette = {
  posti: 4, seme: 'tressette-1',
  passi: [
    { dice: (st) => `Giochi in coppia con ${nomeDi(st, 2)}, seduto di fronte.`, mostra: '.ts-posto.p-alto' },
    { dice: 'Hai 10 carte e non c’è briscola. Dalla più forte alla più debole le carte sono: tre, due, asso, re, cavallo, fante, 7, 6, 5 e 4.', mostra: MANO },
    { dice: (st, a) => `Apri tu la presa. Gioca ${la(a.card)}.`,
      // la carta più forte del seme più lungo, senza segnale: si impara chi prende
      mossa: (st) => { const m = mosse(st, 'gioca').filter((a) => !a.segnale); const forza = (c) => [0, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7][rankOf(c)]; const lungo = (c) => m.filter((x) => suitOf(x.card) === suitOf(c)).length; return m.slice().sort((x, y) => lungo(y.card) - lungo(x.card) || forza(y.card) - forza(x.card))[0] || null; } },
    { dice: 'Gli altri devono rispondere al seme. Chi non ce l’ha gioca la carta che vuole, ma non prende.', aspetta: true },
    { dice: (st) => { const t = st.view.lastTrick; const chi = t ? nomeDi(st, t.winner) : ''; return `${t ? `${chi === 'tu' ? 'Hai preso tu' : `Ha preso ${chi}`}: la carta più alta del seme giocato per primo. ` : ''}${PUNTI_TRESSETTE}`; }, mostra: '.tel-conti' },
    { dice: (st) => `Contano anche l’ultima presa e le accuse. Vince la coppia che arriva a ${st.view.target}.`, fine: true },
  ],
};

// ---- Cucù: un giro ----
// ---- Cavadduzzu: si sceglie il cavallo e si scoprono le carte ----
const cavadduzzu = {
  posti: 4, seme: 'cavadduzzu-1',
  zitte: ['tifa'],   // «Curri!» si può toccare quando si vuole: nel giro non serve e non dà avvisi
  passi: [
    { dice: 'Ci sono quattro cavalli, uno per seme. Scegli il tuo: per esempio quello di coppe.', mossa: (st) => mosse(st, 'punta').find((a) => a.seme === 'C') || null, mostra: '[data-act="punta:C"]' },
    { dice: 'Gli altri scelgono il loro cavallo. Anche più persone possono scegliere lo stesso.', aspetta: (st) => st.view.phase !== 'puntata' },
    // le carte escono da sole (rules.automatica, 20/12): nessuno preme niente
    { dice: 'Le carte escono da sole. Il cavallo del seme uscito avanza di una stazione.', aspetta: (st) => (st.view.uscite?.length || 0) >= 1 },
    { dice: 'Durante la corsa tocca «Curri!» per tifare. Il tifo non fa correre il cavallo: decidono le carte.', aspetta: (st) => (st.view.uscite?.length || 0) >= 3 },
    { dice: 'Vince chi ha scelto il cavallo che arriva per primo in fondo alle sette stazioni.', fine: true },
  ],
};

const cucu = {
  posti: 5, seme: 'cucu-1',
  passi: [
    { dice: 'Hai una carta sola e gli altri non la vedono. Il re è la più alta, l’asso la più bassa.', mostra: '.tel-mano' },
    { dice: (st, a) => { const c = VALE[rankOf(st.view.card)], carta = Maiuscola(c === 'asso' ? 'l’asso' : `il ${c}`); return a.type === 'scambio' ? `${carta} è basso: tocca «Cambio». Dai la tua carta a ${nomeDi(st, st.view.next)} e prendi la sua.` : `${carta} è alto: tocca «Sto» e lo tieni.`; },
      mossa: (st) => mosse(st, rankOf(st.view.card) <= 4 ? 'scambio' : 'tengo')[0] || mosse(st, 'tengo')[0] || null,
      // i due pulsanti del turno: «Cambio» (con chi viene dopo) e «Sto»
      mostra: (st, a) => (a?.type === 'scambio' ? '[data-act="scambio"]' : '[data-act="tengo"]') },
    { dice: 'Gli altri tengono la carta o la scambiano con chi viene dopo di loro. Il re e il cavallo restano scoperti: il re blocca lo scambio, il cavallo lo fa passare al giocatore successivo.', aspetta: true },
    { dice: (st) => { const s = st.view.summary; if (!s) return 'Si scoprono le carte.'; const chi = s.losers.map((p) => nomeDi(st, p)); return `Carte scoperte. La più bassa è di ${chi.join(' e ')}: ${chi.includes('tu') && chi.length === 1 ? 'perdi' : chi.length > 1 ? 'perdono' : 'perde'} una vita.`; }, mostra: '.cu-giocatori' },
    { dice: 'Chi resta senza vite esce. Vince l’ultimo rimasto.', fine: true },
  ],
};

// ---- Sette e mezzo: una mano da banco ----
const totale = (st) => st.view.players?.[st.view.seat]?.total;
const numero = (x) => String(x).replace('.5', ' e mezzo').replace(/^0 e mezzo$/, 'mezzo');
const setteEMezzo = {
  posti: 4, seme: 'sette-e-mezzo-3',
  passi: [
    { dice: 'Tu tieni il banco: gli altri giocano prima e tu per ultimo. Ognuno ha già messo in gioco un gettone.', mostra: '.sm-giocatori' },
    { dice: 'L’asso vale 1 punto, le carte dal 2 al 7 valgono il loro numero e le figure mezzo punto. Se superi sette e mezzo, sballi.', aspetta: true },
    { dice: (st, a) => (a.type === 'carta' ? `Tocca a te. Hai ${numero(totale(st))}: è poco, chiedi una carta.` : `Hai ${numero(totale(st))}: è meglio fermarsi.`),
      mossa: (st) => mosse(st, totale(st) <= 4.5 ? 'carta' : 'sto')[0] || null },
    { dice: (st, a) => (a.type === 'carta' ? `Ora hai ${numero(totale(st))}: chiedi ancora.` : `Ora hai ${numero(totale(st))}: è meglio fermarsi.`),
      mossa: (st) => (st.view.phase === 'banco' ? mosse(st, totale(st) <= 4.5 ? 'carta' : 'sto')[0] || null : null) },
    { dice: (st, a) => `Hai ${numero(totale(st))}: è meglio fermarsi.`, mossa: (st) => (st.view.phase === 'banco' ? mosse(st, 'sto')[0] || null : null) },
    { dice: (st) => { const t = totale(st); return `${t > 7.5 ? 'Hai sballato: dai un gettone a chi è rimasto in gioco.' : `Hai ${numero(t)}.`} Chi ha più punti del banco riceve un gettone, gli altri ne danno uno.`; }, mostra: '.sm-giocatori' },
    { dice: 'I gettoni non hanno valore: servono solo a tenere il conto. Dopo 10 mani vince chi ne ha di più.', fine: true },
  ],
};

// ---- Tombola: tre numeri ----
const tombola = {
  posti: 4, seme: 'tombola-1',
  passi: [
    { dice: 'Hai 2 cartelle. Quando esce un tuo numero, toccalo: ci cade sopra un fagiolo.', mostra: '.cartelle' },
    // i numeri escono da soli (rules.automatica, 20/12): nessuno preme «Estrai»
    { dice: 'I numeri escono da soli, uno alla volta. Se ne dimentichi uno, si segna da solo.', aspetta: (st) => st.view.last != null },
    { dice: (st) => `È uscito ${[1, 8, 11].includes(st.view.last) || (st.view.last >= 80 && st.view.last <= 89) ? 'l’' : 'il '}${st.view.last}.`, mostra: '.tb-ultimo' },
    { dice: 'Ne escono altri.', aspetta: (st) => (st.view.drawn?.length || 0) >= 3 },
    { dice: 'I premi vanno in quest’ordine: ambo, terno, quaterna e cinquina con i numeri di una riga, poi tombola con tutta la cartella.', mostra: '.tb-in-palio' },
    { dice: 'Ogni premio va al primo che lo completa.', fine: true },
  ],
};

// ---- Scala 40: un turno ----
const scala40 = {
  posti: 4, seme: 'scala-1',
  passi: [
    { dice: 'Hai 13 carte. Devi fare scale dello stesso seme e tris.', mostra: '.tel-mano' },
    { dice: 'Ogni turno comincia pescando. Pesca dal tallone.', mossa: (st) => (st.legal || []).find((a) => a.type === 'pesca' && a.da === 'tallone') || null, mostra: '[data-act="tallone"]' },
    { dice: 'La prima volta che cali devi aprire con giochi che valgono almeno 40 punti.', mostra: '.tel-mano' },
    { dice: (st, a) => `Il turno finisce con uno scarto. Tocca ${la(a.card)}, poi il pozzo.`,
      // la carta più alta che non sta in nessun gioco possibile
      mossa: (st) => { const sc = mosse(st, 'scarta'); const usate = new Set(mosse(st, 'prepara').flatMap((a) => a.cards)); return sc.filter((a) => !usate.has(a.card) && suitOf(a.card) !== 'J').sort((x, y) => rankOf(y.card.split('#')[0]) - rankOf(x.card.split('#')[0]))[0] || sc[0] || null; } },
    { dice: 'Giocano gli altri: pescano, calano se possono, scartano.', aspetta: true },
    { dice: 'Chi scarta l’ultima carta chiude la mano. Gli altri contano i punti delle carte rimaste in mano: chi arriva a 101 punti viene eliminato.', fine: true },
  ],
};

// ---- Ramino: un turno con una scala, senza minimo di punti ----
const ramino = {
  posti: 3, seme: 'ramino-2',
  passi: [
    { dice: 'Hai 10 carte. Devi fare scale dello stesso seme e tris.', mostra: '.tel-mano' },
    { dice: 'Ogni turno comincia pescando. Pesca dal tallone.', mossa: (st) => (st.legal || []).find((a) => a.type === 'pesca' && a.da === 'tallone') || null, mostra: '[data-act="tallone"]' },
    { dice: 'Hai 3 carte di fila dello stesso seme: è una scala. Puoi calarla subito, senza un minimo di punti. Tocca le carte, poi il «+».',
      mossa: (st) => mosse(st, 'cala').filter((a) => a.cards.length === 3 && !a.jolly)[0] || null },
    { dice: (st, a) => `Il turno finisce con uno scarto. Tocca ${la(a.card)}, poi il pozzo.`,
      // la carta più alta che non sta in nessun gioco possibile
      mossa: (st) => { const sc = mosse(st, 'scarta'); const usate = new Set([...mosse(st, 'cala'), ...mosse(st, 'attacca')].flatMap((a) => a.cards || [a.card])); return sc.filter((a) => !usate.has(a.card) && suitOf(a.card) !== 'J').sort((x, y) => rankOf(y.card.split('#')[0]) - rankOf(x.card.split('#')[0]))[0] || sc[0] || null; } },
    { dice: 'Giocano gli altri: pescano, calano o attaccano carte anche ai tuoi giochi, poi scartano.', aspetta: true },
    { dice: 'Chi scarta l’ultima carta chiude. Gli altri contano le carte rimaste in mano: chi arriva a 101 punti viene eliminato.', fine: true },
  ],
};

// ---- Burraco: un turno con una scala ----
const naturale = (a) => a.cards.every((c) => suitOf(c) !== 'J' && rankOf(c.split('#')[0]) !== 2) && new Set(a.cards.map(suitOf)).size === 1;
const burraco = {
  posti: 4, seme: 'burraco-1',
  passi: [
    { dice: (st) => `Giochi in coppia con ${nomeDi(st, 2)}. Hai 11 carte e da parte ci sono 2 pozzetti.`, mostra: '.tel-mano' },
    { dice: 'Ogni turno comincia pescando. Pesca dal mazzo.', mossa: (st) => mosse(st, 'pesca')[0] || null },
    { dice: (st, a) => `Hai 3 carte di fila dello stesso seme: è una scala. Toccale una alla volta, poi cala.`,
      mossa: (st) => mosse(st, 'cala').filter((a) => a.cards.length === 3 && naturale(a))[0] || null },
    { dice: (st, a) => `Il turno finisce con uno scarto. Tocca ${la(a.card)}, poi gli scarti.`,
      mossa: (st) => { const sc = mosse(st, 'scarta'); return sc.filter((a) => suitOf(a.card) !== 'J' && rankOf(a.card.split('#')[0]) !== 2).sort((x, y) => rankOf(y.card.split('#')[0]) - rankOf(x.card.split('#')[0]))[0] || sc[0] || null; } },
    { dice: 'Giocano gli altri tre.', aspetta: true },
    { dice: (st) => `Un gioco di almeno 7 carte è un burraco. Per chiudere devi aver preso il pozzetto e fatto almeno un burraco. Si gioca fino a ${st.view.target} punti.`, fine: true },
  ],
};

// ---- Mercante in fiera: un'asta e una carta scoperta (senza computer: gli altri sono comparse) ----
const mercante = {
  posti: 3, seme: 'mercante-1',
  // le comparse fanno la prima offerta all'asta; dopo la prima carta uscita una chiede una figura a chi impara (posto 0)
  altri(vista, m){
    if (vista.lot) return vista.lot.by == null ? m.find((a) => a.type === 'offri') || null : null;
    const tua = vista.hands[0].find((c) => m.some((a) => a.type === 'chiedi' && a.card === c && a.price === 5));
    return vista.drawn.length && vista.last?.type === 'estratta' && !vista.richieste.length && tua ? { type: 'chiedi', card: tua, price: 5 } : null;
  },
  passi: [
    { dice: 'Queste sono le tue figure. Qui tutti vedono le figure di tutti.', mostra: '.tel-mano' },
    { dice: 'Sei il mercante. Metti all’asta la carta avanzata.', mossa: (st) => mosse(st, 'lotto')[0] || null, mostra: '[data-act="lotto:1"]' },
    { dice: 'Gli altri offrono gettoni.', aspetta: (st) => st.view.lot?.by != null || !st.view.lot },
    { dice: (st) => `${Maiuscola(nomeDi(st, st.view.lot?.by))} offre ${st.view.lot?.bid === 1 ? '1 gettone' : `${st.view.lot?.bid} gettoni`}. Offri di più.`, mossa: (st) => mosse(st, 'offri')[1] || null, mostra: (st, a) => a && `[data-act="offri:${a.amount}"]` },
    // il martelletto lo batte il tavolo (22/12)
    { dice: 'Il tavolo conta fino a tre. Se nessuno rilancia, la carta è tua.', aspetta: (st) => !st.view.lot },
    // dopo l'asta le carte escono da sole (rules.automatica, 20/12)
    { dice: 'Ora le carte del tuo mazzo escono da sole, una alla volta.', aspetta: (st) => st.view.last?.type === 'estratta' },
    { dice: (st) => { const l = st.view.last; return l?.type === 'estratta' ? `È uscita la carta «${nomeFigura(l.card)}». ${l.seat == null ? 'Non l’aveva nessuno.' : `${Maiuscola(nomeDi(st, l.seat))} ${nomeDi(st, l.seat) === 'tu' ? 'la perdi' : 'la perde'}.`}` : 'Chi ha la figura uguale la perde.'; }, mostra: '.tel-tavolo' },
    { dice: 'Intanto si compra e si vende. Qualcuno vuole una tua figura.', aspetta: (st) => st.view.richieste.length > 0 || st.view.phase !== 'estrazione' },
    { dice: (st) => { const r = st.view.richieste[0]; return r ? `${Maiuscola(nomeDi(st, r.da))} ti offre ${r.price} gettoni per ${nomeInFrase(r.card)}. Se accetti, i gettoni sono tuoi.` : 'Gli altri possono offrirti gettoni per una tua figura.'; },
      mossa: (st) => mosse(st, 'accetta')[0] || null, mostra: (st, a) => a && `[data-act="accetta:${a.card}:${a.da}:${a.price}"]` },
    { dice: 'Alla fine si scoprono le carte premio. Chi ha la figura uguale prende i gettoni. Vince chi ne ha di più.', fine: true },
  ],
};

// ---- Asino: una pescata ----
const asino = {
  posti: 3, seme: 'asino-1',
  passi: [
    { dice: 'Le coppie di carte uguali sono già scartate. Ti restano queste carte.', mostra: '.tel-mano' },
    { dice: (st) => `Tocca una carta coperta di ${nomeDi(st, st.view.from)}: si alza, ma puoi ancora cambiare idea.`, mossa: (st) => mosse(st, 'punta')[0] || null, mostra: '[data-act="dito-0"]' },
    { dice: 'Prendi la carta alzata. Se fa coppia con una delle tue, le scarti.', mossa: (st) => mosse(st, 'pesca').find((a) => a.pos === st.view.dito) || null, mostra: '[data-act="prendi"]' },
    { dice: 'Ora gli altri pescano, uno dopo l’altro.', aspetta: true },
    { dice: 'Chi finisce le carte è salvo. Chi resta con l’ultima, quella senza gemella, è l’asino.', fine: true },
  ],
};

// ---- Briscola chiamata: una chiamata, il seme, una carta ----
/** Il seme da scegliere nel giro: dove ho più carte e non ho la carta chiamata (così c'è un compagno da scoprire). */
const semeChiamata = (st) => {
  const mano = st.view.hand || [], r = st.view.rank;
  const conta = (s) => mano.filter((c) => suitOf(c) === s).length;
  const m = mosse(st, 'seme').slice().sort((x, y) => mano.includes(`${x.suit}${r}`) - mano.includes(`${y.suit}${r}`) || conta(y.suit) - conta(x.suit));
  return m[0] || null;
};
const diceContratto = (st) => {
  const v = st.view, chi = nomeDi(st, v.chiamante), c = la(v.chiamata);
  if (chi === 'tu') return `Hai chiamato ${c}. Chi ha quella carta è il tuo compagno, ma non lo dice: lo scopri quando la gioca.`;
  if ((v.hand || []).includes(v.chiamata)) return `${chi} ha chiamato ${c}. Ce l’hai tu: sei il suo compagno, ma non lo dici.`;
  return `${chi} ha chiamato ${c}. Chi ha quella carta è il suo compagno segreto. Tu giochi contro di loro.`;
};
// Il giro regge due strade: gli altri chiamano più basso (e allora passi), oppure passano tutti (e scegli il seme).
// I passi con una mossa che non c'è si saltano da soli (apps/hub/src/prova.js).
const briscolaChiamata = {
  posti: 5, seme: 'briscola-chiamata-1',
  passi: [
    { dice: 'Si gioca in 5, con 8 carte a testa. Prima c’è l’asta: parli tu per primo.', mostra: MANO },
    { dice: 'Chiama l’asso. Chi parla dopo di te deve chiamare una carta più bassa, oppure passare.',
      mossa: (st) => mosse(st, 'chiama').find((a) => a.rank === 1) || null, mostra: '[data-act="chiama-1"]' },
    { dice: 'Ora parlano gli altri quattro, uno alla volta.', aspetta: true },
    { dice: (st) => { const o = st.view.asta?.offerta; return `${Maiuscola(nomeDi(st, o?.seat))} ha chiamato ${VALE[o?.rank] === 'asso' ? 'l’asso' : `il ${VALE[o?.rank]}`}, che è più basso del tuo asso. Puoi passare, ma chi passa non parla più.`; },
      mossa: (st) => (st.view.phase === 'asta' ? mosse(st, 'passo')[0] || null : null) },
    { dice: 'L’asta va avanti finché resta uno solo. È lui che sceglie la briscola.', aspetta: true },
    { dice: (st, a) => `Hanno passato tutti: l’asta è tua. Scegli la briscola: ${IT_SUIT_NAMES[a.suit]}.`,
      mossa: semeChiamata, mostra: (st, a) => `[data-act="seme-${a.suit}"]` },
    { dice: diceContratto, mostra: '.bc-contratto' },
    { dice: (st, a) => `Cominci tu. Gioca ${la(a.card)}.`,
      mossa: (st) => mosse(st, 'gioca').slice().sort((x, y) => (suitOf(x.card) === st.view.briscola) - (suitOf(y.card) === st.view.briscola) || (PUNTI_BRISCOLA[rankOf(x.card)] || 0) - (PUNTI_BRISCOLA[rankOf(y.card)] || 0) || rankOf(x.card) - rankOf(y.card))[0] || null },
    { dice: 'Prende la briscola più alta. Se non escono briscole, prende la carta più alta del seme giocato per primo.', aspetta: true },
    { dice: 'Chi ha vinto l’asta e il suo compagno devono fare almeno 61 punti su 120. Gli altri tre cercano di impedirlo.', fine: true },
  ],
};

// ---- Solitario: una carta su una colonna, una carta dal tallone ----
/** Una carta sola che va da una colonna a un'altra, e non ha altre mosse: un tocco la sposta. */
const spostaUna = (st) => {
  const m = (st.legal || []).filter((a) => a.type === 'sposta');
  return m.find((a) => a.da[0] === 'c' && a.a[0] === 'c' && a.n === 1 && m.filter((x) => x.da === a.da && x.n === a.n).length === 1) || null;
};
const cimaDi = (st, col) => st.view.cols[Number(col.slice(1))].su.at(-1);
const solitario = {
  posti: 1, seme: 'solitario-4',
  passi: [
    { dice: 'Ci sono 7 colonne. In ognuna solo l’ultima carta è scoperta.', mostra: '.so-colonne' },
    { dice: (st, a) => `Tocca ${la(cimaDi(st, a.da))}: va su ${la(cimaDi(st, a.a))}, perché vale uno in meno ed è dell’altro colore.`,
      mossa: spostaUna, mostra: (st, a) => (a ? `[data-play="${a.da}:1"]` : null) },
    { dice: 'Scopri la carta coperta rimasta in cima alla colonna. Poi gira una carta dal tallone.', mossa: (st) => mosse(st, 'gira')[0] || null, mostra: '[data-act="gira"]' },
    { dice: 'Puoi giocare solo la carta in cima al pozzo. Le basi cominciano dagli assi e salgono fino ai re.', mostra: '.so-basi' },
    { dice: 'In una colonna vuota puoi mettere solo un re. Il solitario riesce quando tutte le 52 carte sono sulle basi.', fine: true },
  ],
};

// ---- Trentuno: un turno ----
const trentuno = {
  posti: 3, seme: 'trentuno-1',
  passi: [
    { dice: (st) => `Hai 3 carte. Contano solo quelle di un seme: l’asso vale 11, le figure 10. Ora hai ${st.view.punteggio}.`, mostra: '.tel-mano' },
    { dice: 'Puoi prendere una carta dal mazzo o dal pozzo. Ora pesca dal mazzo.', mossa: (st) => (st.legal || []).find((a) => a.type === 'pesca' && a.da === 'mazzo') || null, mostra: '[data-act="mazzo"]' },
    { dice: (st, a) => `Ora scarta una carta. Tocca ${la(a.card)}, poi il pozzo.`, mossa: (st) => mosse(st, 'scarta')[0] || null },
    { dice: 'Giocano gli altri.', aspetta: true },
    { dice: 'Dal secondo giro puoi bussare invece di pescare: dai due colpi sulla tavola. È l’ultimo giro, poi chi ha meno punti perde una vita.', fine: true },
  ],
};

// ---- Gioco dell'oca: un lancio ----
const oca = {
  posti: 3, seme: 'oca-1',
  passi: [
    { dice: 'Tutte le pedine partono dal via. Vince chi arriva per primo alla casella 63.' },
    { dice: 'Tocca a te: lancia i due dadi.', mossa: (st) => mosse(st, 'lancia')[0] || null, mostra: '[data-act="lancia"]' },
    { dice: (st) => `Sei alla casella ${st.view.pos[st.me.seat]}. Ora lanciano gli altri.`, aspetta: true },
    { dice: 'Se arrivi su un’oca, avanzi ancora di quanto hai tirato. Le altre caselle speciali ti fanno avanzare, tornare indietro o fermare.', fine: true },
  ],
};

// ---- Quiz delle feste: una domanda ----
const quiz = {
  posti: 3, seme: 'quiz-1', opzioni: { tempo: 0 },   // nel giro di prova nessuna fretta: il tempo chiuderebbe la domanda mentre leggi
  passi: [
    { dice: 'C’è una domanda con 4 risposte. Una sola è giusta.' },
    { dice: 'Scegli una risposta. Poi non potrai più cambiarla.', mossa: (st) => mosse(st, 'rispondi').find((a) => st.view.risposte[a.r] === 'Charles Dickens') || mosse(st, 'rispondi')[0] || null,
      mostra: (st, a) => `[data-act="rispondi:${a?.r}"]` },
    { dice: 'Gli altri vedono solo che hai risposto. Ora rispondono loro.', aspetta: (st) => st.view.phase !== 'domanda' },
    { dice: 'Quando hanno risposto tutti si scopre la risposta giusta. La prima risposta giusta vale 3 punti, la seconda 2, le altre 1. Vince chi ha più punti.', fine: true },
  ],
};

// ---- Nomi, cose, città: una parola, la lettura, il voto su una parola che non è della categoria ----
const PAROLE_M = { 1: ['Maria', 'Mela', 'Milano'], 2: ['Melanzana', 'Mare', 'Messina'] };   // Zio Pino sbaglia apposta
const nomiCoseCitta = {
  posti: 3, seme: 'nomi-7', opzioni: { categorie: 3 },   // con questo seme esce la M
  // gli elenchi di parole stanno solo sul server (services/parole): qui il giudizio c'è solo per le parole delle comparse
  prepara: (s, a) => (s.daControllare && (a.type === 'tempo' || (a.type === 'leggi' && a.k === s.k)) ? { type: 'controlla', esiti: [1, 2].flatMap((i) => PAROLE_M[i].map((p, c) => `${c}:${p.toLowerCase()}:${i === 2 && !c ? 'altrove' : 'si'}`)) } : a),
  // le parole a metà si salvano da sole mentre si scrive, e nella lettura c'è l'«Avanti» del gioco: nel giro non contano
  zitte: ['scrivi', 'leggi'],
  altri: (v, m, seat) => (v.phase === 'scrivi' && !v.consegnato[seat] ? { type: 'basta', parole: PAROLE_M[seat] } : m.find((a) => a.type === 'giudica' && a.voto === 'togli') || null),
  passi: [
    { dice: 'Tra poco esce una lettera: tutte le tue parole cominciano con quella.', mostra: '.nc-rullo' },
    { dice: 'Ecco la lettera…', aspetta: (st) => st.view.phase === 'scrivi' },
    { dice: (st) => `È uscita la ${st.view.lettera}. Scrivi un nome nella prima riga, poi tocca «Non so altro».`, mossa: (st) => mosse(st, 'basta')[0] || null,
      va: (a) => a.type === 'basta' && /^m\p{L}/iu.test(a.parole[0].trim()), altra: 'Prima scrivi un nome con la M.',
      esempio: () => ({ type: 'basta', parole: ['Marco', '', ''] }), mostra: ['input[data-campo="0"]', '[data-act="finito"]'] },
    { dice: 'Ora scrivono gli altri. Chi riempie tutte le righe tocca «Finito», e gli altri hanno ancora 20 secondi.', aspetta: (st) => st.view.phase === 'confronto' && !st.view.titolo },
    { dice: 'Si leggono le parole, una alla volta. In partita la lettura va avanti da sola.', aspetta: (st) => st.view.atto === 'dubbi' },
    { dice: 'Controlliamo noi se le parole esistono. «Melanzana» esiste, ma non è un nome: tocca «Non vale».', mossa: (st) => mosse(st, 'giudica').find((a) => a.seat === 2 && a.voto === 'togli') || null, mostra: '[data-act="giudica:2:togli"]' },
    { dice: 'Votano tutti, tranne chi l’ha scritta.', aspetta: (st) => st.view.atto !== 'dubbi' },
    { dice: 'Una parola che hai scritto solo tu vale 10 punti. Se l’ha scritta anche un altro giocatore, ne vale 5.', mostra: '.nc-righe' },
    { dice: 'Poi si passa alle altre categorie e a un’altra lettera. Vince chi ha più punti.', fine: true },
  ],
};

// ---- Mimi: un turno da mimo ----
const mimi = {
  posti: 4, seme: 'mimi-1',
  zitte: ['tempo'],   // la mossa del tempo è del tavolo: nel giro non succede niente
  altri: () => null,
  passi: [
    { dice: 'Siete due squadre e tocca a te mimare. Solo la tua squadra può indovinare, a voce.' },
    { dice: 'Tocca «Via»: parte il tempo e vedi la parola.', mossa: (st) => mosse(st, 'via')[0] || null, mostra: '[data-act="mm-via"]' },
    { dice: 'Mimala senza parlare. Quando la tua squadra la dice, tocca «Indovinata».', mossa: (st) => mosse(st, 'indovinata')[0] || null, mostra: '[data-act="indovinata"]' },
    { dice: 'Se è troppo difficile tocca «Passo»: ne arriva un’altra, ma non fai punto.', mossa: (st) => mosse(st, 'passo')[0] || null, mostra: '[data-act="passo"]' },
    { dice: 'Quando il tempo scade tocca all’altra squadra. Vince chi indovina più parole.', fine: true },
  ],
};

// ---- Dama: una mossa ----
const dama = {
  posti: 2, seme: 'dama-1',
  passi: [
    { dice: 'Avete 12 pedine a testa, sulle caselle scure. Tu hai il Bianco e muovi per primo.', mostra: '.dm-damiera' },
    { dice: 'Tocca una pedina, poi la casella dove vuoi metterla. La pedina va avanti di una casella.', mossa: (st) => mosse(st, 'muovi')[0] || null,
      mostra: (st, a) => (a ? [`[data-play="${a.path[0]}"]`, `[data-play="${a.path[1]}"]`] : null) },
    { dice: 'Ora muove l’avversario.', aspetta: true },
    { dice: 'Se puoi prendere una pedina dell’avversario, devi farlo: la salti e la togli dalla scacchiera. La pedina che arriva in fondo diventa dama.', fine: true },
  ],
};

// ---- Domino: due tessere ----
const pesoTessera = (t) => String(t).split('-').reduce((n, x) => n + Number(x), 0);
const tesseraPesante = (st) => mosse(st, 'gioca').slice().sort((x, y) => pesoTessera(y.tessera) - pesoTessera(x.tessera))[0] || null;
const domino = {
  posti: 2, seme: 'domino-3',
  passi: [
    { dice: 'Hai 7 tessere. Le altre stanno coperte nel mucchio.', mostra: '.do-mano' },
    { dice: 'Cominci tu: tocca una tessera per metterla in tavola.', mossa: tesseraPesante, mostra: (st, a) => (a ? `[data-play="${a.tessera}"]` : null) },
    { dice: (st) => `Ora gioca ${primo(st)}: attacca una tessera che ha un numero uguale a uno dei due estremi della fila.`, aspetta: true },
    { dice: 'Tocca una tessera che si attacca alla fila.', mossa: (st) => { const m = mosse(st, 'gioca'); return m.filter((a) => m.filter((b) => b.tessera === a.tessera).length === 1).sort((x, y) => pesoTessera(y.tessera) - pesoTessera(x.tessera))[0] || null; },
      mostra: (st, a) => (a ? `[data-play="${a.tessera}"]` : null) },
    { dice: 'Se non hai la tessera giusta, peschi dal mucchio. Chi finisce le tessere segna i punti di quelle rimaste in mano agli altri.', fine: true },
  ],
};

// ---- Scacchi: la prima mossa ----
const scacchi = {
  posti: 2, seme: 'scacchi-1',
  passi: [
    { dice: 'Avete 16 pezzi a testa. Tu hai il Bianco e muovi per primo.', mostra: '.sk-scacchiera' },
    { dice: 'Tocca il pedone davanti al re, poi la casella due passi più avanti. Alla prima mossa il pedone può fare due passi.',
      mossa: (st) => mosse(st, 'muovi').find((a) => a.da === 'e2' && a.a === 'e4') || null, mostra: ['[data-play="e2"]', '[data-play="e4"]'] },
    { dice: 'Ora muove l’avversario.', aspetta: true },
    { dice: 'Tocca un pezzo per vedere dove può andare. Vinci quando il re avversario è sotto scacco e non può più salvarsi: è scacco matto.', fine: true },
  ],
};

// ---- Diecimila: un lancio ----
const diecimila = {
  posti: 2, seme: 'diecimila-3',
  passi: [
    { dice: 'Hai 6 dadi. Tocca «Lancia».', mossa: (st) => mosse(st, 'lancia')[0] || null },
    { dice: 'Ogni 1 vale 100 punti, ogni 5 vale 50 e tre dadi uguali valgono 100 volte il numero. Tocca i dadi che fanno punti, poi «Tieni».',
      mossa: (st) => { const m = (st.view.mosse || []).slice().sort((x, y) => y.punti - x.punti || y.dadi.length - x.dadi.length)[0]; return m ? mosse(st, 'tieni').find((a) => a.dadi.join() === m.dadi.join()) || null : null; },
      mostra: (st, a) => (a ? [...a.dadi.map((i) => `[data-play="${i}"]`), '[data-act="tieni"]'] : null) },
    { dice: (st) => `Hai ${st.view.puntiTurno} punti nel turno. Se rilanci i dadi rimasti e non fai punti, li perdi tutti. Tocca «Fermati» per segnarli.`, mossa: (st) => mosse(st, 'fermati')[0] || null },
    { dice: 'Ora lancia l’avversario. Chi arriva a 10 000 punti apre l’ultimo giro, poi vince chi ha più punti.', fine: true },
  ],
};

// ---- Backgammon: il lancio d'apertura e una mossa ----
const backgammon = {
  posti: 2, seme: 'backgammon-1',
  passi: [
    { dice: 'Avete 15 pedine a testa. Le tue vanno verso la tua casa, in basso a destra, e quelle dell’avversario vanno nel verso opposto.', mostra: '.bg-tavola' },
    { dice: 'Lanciate un dado a testa: chi fa il numero più alto comincia e muove con quei due dadi. Tocca «Lancia».', mossa: (st) => mosse(st, 'lancia')[0] || null },
    { dice: 'Ora tocca all’avversario.', aspetta: true },
    { dice: 'Tocca a te. Se hai già lanciato i dadi, tocca una pedina evidenziata: avanza del numero di un dado. Altrimenti tocca «Lancia».',
      mossa: (st) => mosse(st, 'lancia')[0] || null },
    { dice: 'Due pedine sulla stessa punta la chiudono. Una pedina sola si può colpire e finisce sulla barra. Vince chi porta fuori per primo tutte le sue pedine.', fine: true },
  ],
};

// ---- Scopa a 15, Cirulla: la presa a 15 (e nella Cirulla la bussata e l'asso che prende tutto) ----
const fa15 = (a) => a.take?.length && a.take.reduce((t, c) => t + rankOf(c), 0) + rankOf(a.card) === 15;
const dice15 = (st, a) => (fa15(a) ? `Con ${la(a.card)} prendi ${elenco(a.take)}: insieme fanno 15.` : dicePresa(st, a));
const scopa15 = {
  posti: 2, seme: 'scopa-15-14',
  passi: [
    { dice: 'In tavola ci sono 4 carte scoperte.', mostra: '.sc-tavola' },
    { dice: 'Con una carta prendi le carte che, sommate alla tua, fanno 15. Le carte uguali non si prendono.', mostra: MANO },
    { dice: dice15, mossa: presaOCarta },
    { dice: (st) => `Ora gioca ${primo(st)}.`, aspetta: true },
    { dice: (st) => `${diceUltima(st)} Se puoi prendere in più modi, scegli tu.`, mostra: '.sc-tavola' },
    { dice: dice15, mossa: presaOCarta },
    { dice: (st) => `Chi svuota la tavola fa scopa. Alla fine si contano carte, denari, settebello, primiera e scope. Vince chi arriva a ${st.view.target}.`, fine: true },
  ],
};
// la mossa della Cirulla: l'asso che prende tutto, se c'è; altrimenti una presa a 15; altrimenti come nella Scopa
const presaCirulla = (st) => {
  const m = mosse(st, 'gioca'), tavola = st.view.table.length;
  return m.find((a) => rankOf(a.card) === 1 && a.take?.length === tavola && tavola > 1) || m.find(fa15) || presaOCarta(st);
};
const cirulla = {
  posti: 2, seme: 'cirulla-22',
  passi: [
    { dice: 'In tavola ci sono 4 carte. Con una carta prendi quella uguale, quelle che sommate danno il suo valore oppure quelle che, sommate alla tua, fanno 15.', mostra: '.sc-tavola' },
    { dice: (st) => `La somma delle tue 3 carte è ${(st.view.hand || []).reduce((t, c) => t + rankOf(c), 0)}: con 9 o meno puoi bussare e fai 3 scope. Le carte restano scoperte.`,
      mossa: (st) => mosse(st, 'bussa').find((a) => a.valore == null) || null, mostra: '[data-act="bussa"]' },
    { dice: (st, a) => (rankOf(a.card) === 1 && a.take?.length > 1 ? 'Se in tavola non c’è un asso, l’asso prende tutte le carte: è scopa.' : dice15(st, a)), mossa: presaCirulla },
    { dice: (st) => `Ora gioca ${primo(st)}.`, aspetta: true },
    { dice: (st) => `${diceUltima(st)} Il sette di coppe è la matta: per bussare vale quanto ti serve.`, mostra: '.sc-tavola' },
    { dice: (st, a) => dice15(st, a), mossa: presaCirulla },
    { dice: (st) => `Si contano scope, carte, denari, settebello e primiera, più la piccola e la grande di denari. Vince chi arriva a ${st.view.target}.`, fine: true },
  ],
};

// ---- Traversone: una presa a non prendere ----
const FORZA_TS = [0, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7];
const traversone = {
  posti: 4, seme: 'traversone-1',
  passi: [
    { dice: 'Ognuno gioca per sé e cerca di prendere meno punti possibile.', mostra: '.trv-giocatori' },
    { dice: 'Hai 10 carte e non c’è briscola. Dalla più forte alla più debole le carte sono: tre, due, asso, re, cavallo, fante, 7, 6, 5 e 4.', mostra: MANO },
    { dice: (st, a) => `Cominci tu con una carta bassa: gioca ${la(a.card)}.`,
      // la carta più debole che non vale niente: si impara a non prendere
      mossa: (st) => mosse(st, 'gioca').filter((a) => a.card !== 'B1').sort((x, y) => FORZA_TS[rankOf(x.card)] - FORZA_TS[rankOf(y.card)])[0] || mosse(st, 'gioca')[0] || null },
    { dice: 'Gli altri devono rispondere al seme. Prende la carta più alta del seme giocato per primo.', aspetta: true },
    { dice: (st) => { const t = st.view.lastTrick; const chi = t ? nomeDi(st, t.winner) : ''; return `${t ? `${chi === 'tu' ? 'Hai preso tu' : `Ha preso ${chi}`}. ` : ''}L’asso vale 1 punto, tre, due e figure un terzo. L’asso di bastoni vale 11.`; }, mostra: '.trv-centro' },
    { dice: (st) => `Chi fa l’ultima presa riceve i punti che mancano a 21. Chi arriva a ${st.view.limite} esce; quando restano in due, vince chi ha meno punti.`, fine: true },
  ],
};

export const PROVE = Object.freeze({ briscola, scopa, burraco, 'scala-40': scala40, ramino, tressette, scopone, rubamazzo, tombola, cavadduzzu, cucu, 'sette-e-mezzo': setteEMezzo, 'mercante-in-rete': mercante,
  asino, trentuno, oca, quiz, 'nomi-cose-citta': nomiCoseCitta, mimi, solitario, 'briscola-chiamata': briscolaChiamata, dama, scacchi, backgammon, domino, diecimila,
  'scopa-15': scopa15, cirulla, traversone });
export const haProva = (id) => !!PROVE[id];
