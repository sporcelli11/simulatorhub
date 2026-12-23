// Prove delle frasi comuni della partita (apps/hub/src/frasi.js): il turno senza «a lui» né «a Anna», un tocco o due
// secondo la memoria del dispositivo, le carte ferme e la riserva quando il tavolo non dice perché.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { fineMano, tocca, aNome, unTocco, conferma, mosseDi, perche, FERMA, daLeCarte, coppia, momento, azioni, toccoCarta, cartaMano, turnoCarta, tuoTurno, conta, pedina, dettagli, conti, testoVisibile, prende, unAttimo, GUARDI, targhetta, valoreFine, parolaDi, squadra, chiFa, segniPosto, conSegno, chiRiga, voceChi, persone } from '../../apps/hub/src/frasi.js';
import { persona } from '../../apps/hub/src/dati.js';

const members = [{ name: 'Anna', seat: 0, capo: true }, { name: 'Bruno', seat: 1 }, { name: 'Ugo <b>', seat: 2 }, { name: 'Èrica', seat: 3 }];
const st = (seat, legal = [], view = {}) => ({ table: { members }, me: seat == null ? null : { seat }, legal, view });

/** Un finto browser con la sua memoria: getItem può anche lanciare un errore, come in certe navigazioni private. */
function browser(value, { rompi = false } = {}){
  globalThis.window = { localStorage: { getItem(k){ if (rompi) throw new Error('vietato'); return k === 'desco.conferma' ? value : null; } } };
}
afterEach(() => { delete globalThis.window; });
/** Il testo che si legge a parole: quello visibile senza l'iniziale nella pedina (aria-hidden, è un disegno). */
const testoVisto = (html) => testoVisibile(String(html).replace(/<span class="pedina[^"]*" aria-hidden="true">[^<]*<\/span>/g, ''));

test('tocca: «Tocca a te», «Tocca ad Anna», «Tocca a Bruno»; mai «a lui» né «a» davanti a vocale', () => {
  const t = (x, seat) => testoVisto(tocca(x, seat));
  assert.equal(tocca(st(0), 0), 'Tocca a te');
  assert.equal(t(st(1), 0), 'Tocca ad Anna');
  assert.equal(t(st(0), 1), 'Tocca a Bruno');
  assert.equal(t(st(0), 3), 'Tocca ad Èrica');
  assert.equal(t(st(null), 0), 'Tocca ad Anna', 'chi guarda vede il nome');
  assert.equal(t(st(0), 2), 'Tocca ad Ugo &lt;b&gt;', 'il nome passa da esc');
  assert.equal(t(st(0), 5), 'Tocca a Posto 6');
  // chi tocca: la pedina (nascosta al lettore di schermo, con l'anello del turno) e la frase scritta, che si legge
  assert.match(tocca(st(1), 0), /^<span class="chi-fa"><span class="pedina avatar g1 turno" aria-hidden="true">A<\/span><span class="chi-fa-testo">Tocca ad Anna<\/span><\/span>$/);
  assert.doesNotMatch(tocca(st(1), 0), /aria-label/, 'il nome si legge dal testo, non da un aria-label');
  for (let s = 0; s < 4; s++) for (const me of [0, 1, null]) assert.doesNotMatch(t(st(me), s), /a lui|\ba [AEIOUÈ]/);
  assert.equal(aNome('Ida'), 'ad Ida');
  assert.equal(aNome('Zio Pino'), 'a Zio Pino');
});

test('un tocco: solo se la memoria non dice «due» e la carta ha una sola mossa valida in st.legal', () => {
  const legal = [{ type: 'gioca', card: 'D7', take: ['C7'] }, { type: 'gioca', card: 'D7', take: ['C3', 'S4'] }, { type: 'gioca', card: 'B2', take: [] }];
  browser(null);
  assert.equal(conferma(), 'uno', 'chiave assente: un tocco');
  assert.equal(unTocco(st(0, legal), 'B2'), true);
  assert.equal(unTocco(st(0, legal), 'D7'), false, 'due prese: si sceglie');
  assert.equal(unTocco(st(0, legal), 'C1'), false, 'carta senza mosse');
  assert.equal(mosseDi(st(0, legal), 'D7').length, 2);
  browser('due');
  assert.equal(conferma(), 'due');
  assert.equal(unTocco(st(0, legal), 'B2'), false);
  browser('uno');
  assert.equal(unTocco(st(0, legal), 'B2'), true);
  browser('qualcosa');
  assert.equal(conferma(), 'uno', 'valore sconosciuto: di base');
  browser('due', { rompi: true });
  assert.equal(conferma(), 'uno', 'memoria che non si legge: di base');
});

test('fuori dal browser (prove in node) vale la forma esplicita a due tocchi', () => {
  assert.equal(typeof window, 'undefined');
  assert.equal(conferma(), 'due');
  assert.equal(unTocco(st(0, [{ type: 'gioca', card: 'B2' }]), 'B2'), false);
});

test('carte ferme: la frase del tavolo (view.vincolo) o la riserva', () => {
  assert.equal(perche(st(0, [], { vincolo: 'Rispondi a coppe' })), 'Rispondi a coppe');
  assert.equal(perche(st(0, [], { vincolo: null })), FERMA);
  assert.equal(FERMA, 'Ora non puoi giocare questa carta', 'al più cinque parole (08, 09 §2)');
  assert.equal(perche(st(0, [], { vincolo: '<i>' })), '&lt;i&gt;');
});

test('tocco su una carta della mano: un tocco gioca la mossa unica, più mosse alzano, le ferme si alzano e basta', () => {
  const legal = [{ type: 'gioca', card: 'D7', take: ['C7'] }, { type: 'gioca', card: 'D7', take: ['C3', 'S4'] }, { type: 'gioca', card: 'B2', take: [] }];
  const s = st(0, legal, { hand: ['D7', 'B2', 'S5'] });
  browser(null);
  assert.deepEqual(toccoCarta(s, 'B2', null), { action: legal[2], sel: null }, 'una sola mossa: un tocco gioca');
  assert.deepEqual(toccoCarta(s, 'D7', null), { sel: 'D7' }, 'due prese: si alza e compaiono le scelte');
  assert.deepEqual(toccoCarta(s, 'D7', 'D7'), { sel: 'D7' }, 'il secondo tocco non sceglie la presa al posto tuo');
  assert.deepEqual(toccoCarta(s, 'S5', null), { sel: 'S5' }, 'carta ferma nel tuo turno: si alza, nessuna mossa');
  assert.deepEqual(toccoCarta(s, 'S5', 'S5'), { sel: null }, 'un altro tocco la abbassa');
  assert.deepEqual(toccoCarta(s, 'C1', null), { sel: null }, 'carta che non hai');
  const attesa = st(0, [], { hand: ['D7', 'B2'] });
  assert.deepEqual(toccoCarta(attesa, 'D7', null), { sel: null }, 'non è il tuo turno: niente');
  assert.deepEqual(toccoCarta(s, 'D7', 'D7', { secondo: legal[0] }), { action: legal[0], sel: null }, 'secondo tocco con una mossa di base (Tressette senza segnale)');
  browser('due');
  assert.deepEqual(toccoCarta(s, 'B2', null), { sel: 'B2' }, 'due tocchi: il primo alza');
  assert.deepEqual(toccoCarta(s, 'B2', 'B2'), { action: legal[2], sel: null }, 'il secondo gioca');
  assert.deepEqual(toccoCarta(s, 'B2', 'D7'), { sel: 'B2' }, 'un tocco su un’altra carta sposta la scelta');
});

test('carta della mano: .ferma e aria-disabled solo nel tuo turno e solo senza mosse in st.legal', () => {
  const legal = [{ type: 'gioca', card: 'D7' }, { type: 'accusa', combo: 'x' }];
  const s = st(0, legal, { hand: ['D7', 'S5'] });
  assert.equal(turnoCarta(s), true);
  assert.equal(turnoCarta(st(0, [{ type: 'avanti' }])), false, '«avanti» non è il turno di una carta');
  assert.deepEqual(cartaMano(s, 'D7', null), { extra: 'gioca', attrs: 'type="button" data-play="D7"' });
  assert.deepEqual(cartaMano(s, 'S5', 'S5'), { extra: 'ferma scelta', attrs: 'type="button" data-play="S5" aria-disabled="true"' });
  assert.deepEqual(cartaMano(st(0, [], { hand: ['S5'] }), 'S5', null), { extra: '', attrs: 'type="button" data-play="S5"' }, 'fuori turno: nessuna carta spenta');
  // il nastro dice solo «Tocca a te» (09 §4): che cosa fare lo dicono le carte, come si gioca il foglio «?»
  browser(null);
  assert.equal(tuoTurno(), 'Tocca a te');
  browser('due');
  assert.equal(tuoTurno(), 'Tocca a te');
});

// backlog #6 (passo 1) e #13: in partita chi è scollegato e il computer si riconoscono, sul telefono e sulla TV
test('chi siede nel posto: il computer con il robot e «Computer», chi è scollegato con la pedina spenta e «Scollegato»', () => {
  const t = { table: { members: [{ name: 'Anna', seat: 0, capo: true, on: true }, { name: 'Nonna Ada', seat: 1, bot: 'normale', on: true }, { name: 'Bruno', seat: 2, on: false }, { name: 'Carla', seat: 3 }] }, me: { seat: 0 } };
  assert.match(pedina(t, 1), /^<span class="pedina avatar g2" aria-hidden="true"><svg[^>]*data-ico="bot"/, 'il robot al posto dell’iniziale');
  assert.equal(pedina(t, 2), '<span class="pedina avatar g3 assente" aria-hidden="true">B</span>', 'la pedina spenta');
  assert.equal(pedina(t, 3), '<span class="pedina avatar g4" aria-hidden="true">C</span>', 'senza on (viste vecchie, prove): collegato');
  // il segno della persona (segnoPersona di dati.js): la stessa forma della TV in attesa e dell'ovale (14 §2)
  assert.equal(segniPosto(t, 1), '<span class="persona-segno segno-bot segno-posto segno-computer"><span>Computer</span></span>');
  assert.equal(segniPosto(t, 2), '<span class="persona-segno segno-assente segno-posto"><span>Scollegato</span></span>');
  assert.ok(persona({ nome: 'Bruno', assente: true }).includes('<span class="persona-segno segno-assente"><span>Scollegato</span></span>'), 'TV in attesa: lo stesso segno');
  assert.ok(persona({ nome: 'Nonna Ada', bot: 'normale' }).includes('<span class="persona-segno segno-bot"><span>Computer</span></span>'), 'il robot nella pedina, accanto la parola sola');
  assert.equal(segniPosto(t, 0), '');
  assert.equal(segniPosto(t, 3), '');
  // il posto con il segno ha la classe che tiene intero il nome (il segno va a capo)
  assert.deepEqual([0, 1, 2, 3].map((s) => conSegno(t, s)), ['', ' con-segno', ' con-segno', '']);
  // il turno: chi è scollegato ha «Scollegato» accanto (la TV dice perché il tavolo aspetta); il computer il robot e
  // «computer» per il lettore di schermo
  assert.equal(testoVisto(tocca(t, 2)), 'Tocca a Bruno Scollegato');
  assert.match(tocca(t, 2), /class="pedina avatar g3 assente turno"[^]*Tocca a Bruno<\/span><\/span><span class="persona-segno segno-assente segno-posto"><span>Scollegato<\/span><\/span>$/);
  assert.equal(testoVisto(tocca(t, 1)), 'Tocca a Nonna Ada');
  assert.match(tocca(t, 1), /data-ico="bot"[^]*Tocca a Nonna Ada<span class="solo-voce">, computer<\/span>/);
  assert.match(prende(t, 1), /data-ico="bot"[^]*Prende Nonna Ada/, 'il robot in ogni frase con la pedina');
  // le righe della fine: «Computer» dopo il nome, e il nome per il lettore di schermo
  assert.equal(testoVisto(chiRiga(t, [0, 1])), 'Anna e Nonna Ada Computer');
  assert.equal(voceChi(t, [0, 1]), 'Anna e Nonna Ada (computer)');
  assert.equal(voceChi({ table: { members: [{ name: 'Ugo <b>', seat: 0 }] } }, [0]), 'Ugo &lt;b&gt;');
  // le persone dei riepiloghi (Scala 40, il Sette e mezzo che aspetta): «Computer» scritto, lo legge anche il lettore
  assert.equal(testoVisto(persone(t, [0, 1, 2])), 'Anna Nonna Ada Computer Bruno');
  assert.match(persone(t, [1]), /data-ico="bot"[^]*Nonna Ada<span class="persona-segno segno-bot segno-posto segno-computer"><span>Computer<\/span><\/span>/);
});

test('le carte le dà il capotavola; coppie «Noi» e «Loro» per chi siede, i nomi per chi guarda', () => {
  assert.equal(testoVisto(daLeCarte(st(1))), 'Dà le carte Anna');
  assert.match(daLeCarte(st(1)), /data-ico="mazziere"[^]*class="pedina avatar g1" aria-hidden="true">A<[^]*>Dà le carte Anna</, 'l\'icona del mazziere, la pedina, la frase');
  const via = { table: { members: [{ name: 'Anna', seat: 0, capo: true, on: false }, { name: 'Computer', seat: 1, bot: 'normale', on: true }, { name: 'Bruno', seat: 2, on: true }] } };
  assert.equal(testoVisto(daLeCarte(via)), 'Dà le carte Bruno', 'capotavola scollegato: il primo collegato con un posto, non computer');
  const team = (s) => s % 2;
  assert.equal(coppia(st(0), 0, team), 'Noi');
  assert.equal(coppia(st(1), 0, team), 'Loro');
  assert.equal(coppia(st(null), 0, team), 'Anna e Ugo &lt;b&gt;');
});

test('momento e barra delle azioni: una frase con aria-live; al massimo due pulsanti più «Altro…»', () => {
  assert.equal(momento('Tocca a te', { turno: true }), '<p class="momento tocca" aria-live="polite"><span class="nastro">Tocca a te</span></p>', 'nel tuo turno il nastro d\'oro (09 §4)');
  assert.match(momento('Tocca a Bruno'), /^<p class="momento" aria-live="polite">/);
  const b = (x) => `<button class="btn" data-act="${x}">${x}</button>`;
  assert.equal(azioni([]), '<div class="barra-azioni"></div>');
  assert.equal((azioni([b('a'), b('b')]).match(/class="btn"/g) || []).length, 2);
  const tre = azioni([b('a'), b('b'), b('c'), b('d')]);
  assert.match(tre, /<details class="altro"><summary class="btn chiaro">Altro…<\/summary><div class="altro-lista">.*data-act="c".*data-act="d"/);
  assert.ok(tre.indexOf('data-act="b"') < tre.indexOf('<details'), 'i primi due restano in vista');
});

test('pelle «Sul tavolo» (09 §2.3, §4): conti con l\'icona, pedine con l\'iniziale, dettagli chiusi', () => {
  // il conto: icona, numero e la sua parola (14 §1: icona + numero nudo solo per persone e minuti); la frase intera
  // per il lettore di schermo nel nome dell'immagine
  const c = conta('carte', 12, '12 carte prese');
  assert.match(c, /^<span class="conta" data-k="conta-carte" role="img" aria-label="12 carte prese"><svg class="ico" data-ico="carte"[^]*<\/svg><span class="conta-v"><b class="conta-n">12<\/b> <span class="conta-parola">carte<\/span><\/span><\/span>$/, 'con la chiave: morph la riconosce (L1)');
  assert.equal(testoVisto(c), '12 carte');
  assert.equal(testoVisto(conta('prese', 1, '1 presa')), '1 presa', 'una: la parola al singolare');
  assert.equal(testoVisto(conta('punti', '+3', 'Ti segni 3 punti')), '+3 punti');
  assert.equal(testoVisto(conta('punti', '−1', 'Perdi un punto')), '−1 punto');
  assert.equal(testoVisto(conta('giro', 3, 'Mano 3', { parola: 'mano', prima: true })), 'mano 3', 'la parola prima del numero');
  assert.match(conta('scopa', 1, '1 scopa', { piccola: true }), /class="conta piccola"/);
  assert.match(conta('punti', '+2', 'x', { tono: 'piu' }), /class="conta conta-piu"/);
  assert.match(conta('carte', 2, 'x', { nascosta: true }), /^<span class="conta" data-k="conta-carte" aria-hidden="true">/, 'nascosta: la frase è già altrove; la chiave resta');
  assert.match(conta('nessuna', 3, '<b>'), /aria-label="&lt;b&gt;"><span class="conta-v"><b class="conta-n">3<\/b> <\/span>/, 'icona che non c\'è: solo il numero; etichetta sicura');
  assert.equal(parolaDi('gettone', 1), 'gettone');
  assert.equal(parolaDi('gettone', '+8'), 'gettoni');
  assert.equal(parolaDi('vita', '−1'), 'vita');
  const s = { table: { members: [{ name: 'anna', seat: 1 }, { name: 'Bruno', seat: 0 }] } };
  assert.equal(pedina(s, 1), '<span class="pedina avatar g1" aria-hidden="true">A</span>', 'il colore del salotto: ordine di arrivo, non il posto');
  assert.equal(pedina(s, 0), '<span class="pedina avatar g2" aria-hidden="true">B</span>');
  assert.equal(dettagli('Punti <b>', '<table></table>'), '<details class="dettagli"><summary>Punti &lt;b&gt;</summary><table></table></details>');
  assert.equal(conti([null, 0, conta('carte', 2, '2 carte')], 'x'), `<span class="x conti-riga">${conta('carte', 2, '2 carte')}</span>`);
  assert.equal(conti([0, null], 'x'), '', 'R12: niente contatori a zero');
});

test('entità della partita: chi prende, un attimo, chi guarda, targhette, valori di fine, coppie', () => {
  assert.equal(testoVisto(prende(st(0), 1)), 'Prende Bruno');
  assert.match(prende(st(0), 1), /class="pedina avatar g2 prende" aria-hidden="true">B</);
  // a chi ha preso, sul suo telefono: «Prendi», mai il suo nome in terza persona (studio della Scopa del 07/12)
  assert.equal(testoVisto(prende(st(1), 1)), 'Prendi');
  assert.equal(testoVisto(prende({ ...st(1), me: null }, 1)), 'Prende Bruno', 'sulla TV il nome');
  assert.equal(testoVisto(unAttimo()), 'Un momento…');
  assert.match(unAttimo(), /data-ico="clessidra"/);
  assert.equal(testoVisto(GUARDI), 'Stai guardando la partita');
  assert.match(GUARDI, /data-ico="occhio"/);
  // uno stato: rettangolo piatto con la parola (mai un pallino); con voce la parola si vede e la frase si legge
  assert.equal(targhetta('Fuori'), '<span class="stato-etichetta tono-spento targhetta"><span>Fuori</span></span>');
  const t = targhetta('Ultimo giro', { tono: 'attenzione', voce: 'Ultimo giro: il tallone è finito' });
  assert.match(t, /tono-attenzione/);
  assert.equal(testoVisto(t), 'Ultimo giro');
  assert.match(t, /<span class="solo-voce">Ultimo giro: il tallone è finito<\/span>/);
  assert.match(targhetta('Mazziere', { ico: 'mazziere' }), /data-ico="mazziere"[^]*<span>Mazziere<\/span>/);
  // il numero della classifica con l'icona e la parola
  assert.equal(testoVisto(valoreFine(61)), '61 punti');
  assert.equal(testoVisto(valoreFine(1, { ico: 'gettone' })), '1 gettone');
  assert.equal(testoVisto(valoreFine(2, { ico: 'vita' })), '2 vite');
  assert.match(valoreFine(61), /^<b class="fine-valore"><svg[^]*data-ico="punti"[^]*<span class="fine-n">61<\/span> <span class="fine-parola">punti<\/span><\/b>$/);
  // le coppie: due forme (● e ■) con il nome della coppia per il lettore di schermo
  assert.equal(squadra(0), '<span class="squadra" role="img" aria-label="Coppia gialla"></span>');
  assert.equal(squadra(1), '<span class="squadra b" role="img" aria-label="Coppia azzurra"></span>');
  assert.equal(testoVisto(chiFa({ nome: 'Ugo <b>', colore: 3 })), 'Ugo &lt;b&gt;', 'il nome passa da esc');
});

test('fineMano: chi dà le carte ha il pulsante e «Fine della smazzata», mai «Tocca a te» (studio della Scopa del 07/12)', () => {
  const capo = { table: { members: [{ name: 'Anna', seat: 0, capo: true, on: true }] }, me: { seat: 0 }, legal: [{ type: 'avanti' }] };
  const html = fineMano(capo);
  assert.doesNotMatch(html, /Tocca a te|class="nastro"/);
  assert.match(html, /class="momento tocca"/, 'il turno resta (titolo e vibrazione), senza il nastro');
  assert.match(html, /Fine della smazzata/);
  assert.match(html, /data-act="avanti"/);
  assert.equal((html.match(/class="momento/g) || []).length, 1, 'un solo momento');
  assert.match(fineMano({ ...capo, me: { seat: 1 }, legal: [] }), /Dà le carte Anna/);
});
