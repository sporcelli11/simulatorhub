// Prove del tavolo sul telefono prima della partita (PL-A, 08 S10-S14, 09 §4; studio «Dove e contro chi» del 07/12):
// i posti (ogni posto vuoto con «Invita» o «Computer»), «Dove si vede il tavolo» (questo telefono o la TV, poi «TV
// collegata»), il codice piccolo in alto con gli amici, quanti mancano in parole nella riga di stato, Regole, «Via!», e
// le parole contate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../../games/index.js';
import { nomeVetrina } from '../../apps/hub/src/regole.js';
import { gameInfo } from '../../games/catalog.js';

globalThis.location ??= { host: 'desco.example', origin: 'https://desco.example', pathname: '/' };
const { lobbyHTML, elencoPosti, mancano, postiTavolo, pedineHTML, altroCapo, giochiPerVoi, nomeHTML, NOMI_PRONTI, paroleTavolo, TETTO_TAVOLO } = await import('../../apps/hub/src/salotto.js');

const r = { code: 'ABCDE' };
const persona = (id, name, capo = false) => ({ id, name, capo, on: true, seat: null, bot: null });
function stato({ game = 'briscola', tv = 0, played = 0, n = 2, me = 'g1', options = {} } = {}){
  const members = [persona('g1', 'Anna', true), persona('g2', 'Bruno'), persona('g3', 'Carla'), persona('g4', 'Dario')].slice(0, n);
  return { table: { code: r.code, game, phase: 'salotto', played, tv, options, members }, me: members.find((m) => m.id === me) };
}
const salotto = (opts, modo, contro = 'amici') => lobbyHTML(r, stato(opts), gameInfo(opts.game || 'briscola'), { modo, contro });
const conta = (html, re) => (html.match(re) || []).length;
/** Il testo che si vede: senza icone, senza il testo per il lettore di schermo (.solo-voce) e senza attributi. */
const visibile = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<span class="solo-voce">[^<]*<\/span>/g, ' ').replace(/<[^>]+>/g, ' ');
/** Le parole (09 §2): pezzi con almeno una lettera; «2», «4» e «!» non sono parole. */
const parole = (html) => visibile(html).split(/\s+/).filter((t) => /\p{L}/u.test(t));

test('dove si vede il tavolo (studio «Dove e contro chi»): questo telefono o la TV; «Collega la TV» tratteggiata finché non c\'è, poi «TV collegata»', () => {
  const tel = salotto({ n: 1 }, 'telefoni');
  assert.match(tel, /<section class="sezione dove-tavolo" aria-labelledby="sz-dove"><div class="sezione-testa"><h2 class="sezione-titolo" id="sz-dove">Dove si vede il tavolo<\/h2>/, 'una sezione con il suo titolo (ordine delle schermate, 09/12)');
  assert.match(tel, /class="pillola" role="radio" aria-checked="true" data-act="dove" data-val="telefono">[\s\S]*?<span class="nome-telefono">Questo telefono<\/span><span class="nome-computer">Questo computer<\/span>/);
  assert.match(tel, /class="pillola" role="radio" aria-checked="false" data-act="dove" data-val="tv">[\s\S]*?<span>Collega la TV<\/span>/);
  assert.ok(!/tel-tv|btn-tv|data-act="cast"/.test(tel), 'niente «Collega la TV» a parte: la TV si sceglie qui');
  const attesa = salotto({ n: 1 }, 'tv');
  assert.match(attesa, /class="pillola da-collegare" role="radio" aria-checked="true" data-act="dove" data-val="tv">[\s\S]*?<span class="solo-voce">: non collegata, tocca per collegarla<\/span>/, 'scelta ma non collegata: un altro tocco riprova');
  const dopo = salotto({ tv: 1 }, 'telefoni');
  assert.match(dopo, /data-act="dove" data-val="tv">/, 'con la TV collegata vale «TV» anche se il tavolo era su questo telefono');
  assert.match(dopo, /aria-checked="true" data-act="dove" data-val="tv"/);
  assert.match(dopo, /data-val="tv">[\s\S]*?<span>TV collegata<\/span><\/button>/, 'la TV collegata si legge sulla pillola, senza una riga in più');
  assert.ok(!/da-collegare/.test(dopo));
  assert.ok(!/dove-tavolo/.test(salotto({ me: 'g2' }, 'tv')), 'lo sceglie il capotavola');
});

test('con gli amici: il codice piccolo in alto, ogni posto vuoto con «Invita» e «Computer»; il QR sta nel foglio «Invita»', async () => {
  const html = salotto({ n: 1 }, 'telefoni');
  assert.match(html, /<span class="testa-codice"><b aria-hidden="true">ABCDE<\/b><span class="solo-voce">Codice del tavolo: A B C D E<\/span><\/span>/, 'il codice piccolo, letto lettera per lettera');
  assert.ok(!/pannello-codice|invita-qr/.test(html), 'niente riquadro grande con il QR');
  assert.equal(conta(html, /class="posto-riga libero con-scelte"/g), 2, 'al più due posti vuoti con le scelte');
  assert.equal(conta(html, /data-act="invita" data-code="ABCDE">[\s\S]*?<span>Invita<\/span>/g), 2);
  assert.equal(conta(html, /data-act="bot" data-val="normale">[\s\S]*?<span>Computer<\/span>/g), 2, '«Computer» al livello dell\'ultima volta');
  assert.match(lobbyHTML(r, stato({ n: 1 }), gameInfo('briscola'), { modo: 'telefoni', livello: 'bravo' }), /data-act="bot" data-val="bravo"/);
  assert.ok(!/aggiungi-computer|data-act="foglio-computer"|<span>Aggiungi il computer/.test(html), 'una strada sola per il computer: il posto vuoto');
  const mercante = salotto({ game: 'mercante-in-rete', n: 1 }, 'telefoni');
  assert.ok(/<span>Invita<\/span>/.test(mercante) && !/<span>Computer<\/span>/.test(mercante), 'Mercante in fiera: solo «Invita»');
  const { invitaHTML } = await import('../../apps/hub/src/menu-tavolo.js');
  const foglio = invitaHTML('ABCDE');
  assert.match(foglio, /<h3 id="invita-qui">Per chi è qui<\/h3>[\s\S]*?invita-qr[\s\S]*?class="invita-codice"><b aria-hidden="true">ABCDE<\/b>/, 'per chi è qui il QR e il codice grande');
  assert.match(foglio, /<span class="solo-voce">Codice del tavolo: A B C D E\. Apri [^<]* per entrare\.<\/span>/, 'il lettore di schermo legge il codice lettera per lettera');
  assert.match(foglio, /<h3 id="invita-lontano">Per chi è lontano<\/h3>[\s\S]*?data-act="condividi" data-code="ABCDE">[\s\S]*?<span>Invia il link<\/span>/, '«A distanza» è il link');
});

test('contro il computer: niente codice, un posto vuoto solo con «Computer», il computer seduto con il suo livello', () => {
  const st = stato({ n: 1 });
  st.table.members.push({ id: 'b1', name: 'Nonna Ada', capo: false, on: true, seat: null, bot: 'normale' });
  const html = lobbyHTML(r, st, gameInfo('briscola'), { modo: 'telefoni', contro: 'computer' });
  assert.ok(!/testa-codice|ABCDE<\/b>/.test(html), 'niente codice');
  assert.equal(conta(html, /class="posto-riga libero con-scelte"/g), 1);
  assert.ok(!/<span>Invita<\/span>/.test(html), 'niente «Invita»');
  assert.match(html, /class="posto-riga libero con-scelte"[\s\S]*?data-act="bot" data-val="normale">[\s\S]*?<span>Computer<\/span>/);
  assert.match(html, /data-k="mb1"[\s\S]*?class="chip chip-livello" type="button" data-act="foglio-computer" data-id="b1" aria-label="Normale: livello di Nonna Ada, computer. Cambia">[\s\S]*?<span>Normale<\/span><\/button>/, 'si tocca il computer per il livello');
  assert.ok(!/data-act="via-bot"/.test(html), 'una sola azione per riga: «Togli» sta nel foglio del computer (ordine delle schermate, 09/12)');
  assert.match(html, /data-act="via"\s*>/, 'in due: «Via!» pronto');
  assert.match(html, /dove-tavolo/, 'anche da soli la TV');
});

test('il secondo gioco salta la preparazione (S14)', () => {
  const tv = salotto({ tv: 1, played: 1, n: 4 }, 'tv');
  assert.match(tv, /<span>TV collegata<\/span>/);
  assert.ok(!/sezione-nota/.test(tv.match(/aria-labelledby="sz-giocatori"[\s\S]*?<\/section>/)[0]), 'niente da dire accanto a «Giocatori»');
  assert.match(tv, /data-act="via"\s*>/, '«Via!» pronto');
  assert.equal(conta(tv, /posto-riga libero/g), 0, 'tavolo pieno: niente posti vuoti');
});

test('chi manca in parole (S12) nella riga di stato; Regole (S13) sopra «Via!»', () => {
  const rb = GAMES.briscola.rules, rs = GAMES.scopone.rules;
  assert.equal(mancano(rb, 1), 'Manca 1 giocatore');
  assert.equal(mancano(rb, 2), '');
  assert.equal(mancano(rs, 2), 'Mancano 2 giocatori');
  assert.match(mancano(rb, 5), /^Siete troppi: si gioca/);
  const solo = salotto({ n: 1 }, 'tv');
  assert.match(solo, /data-act="via" disabled aria-describedby="via-perche"/);
  assert.match(solo, /<h2 class="sezione-titolo" id="sz-giocatori">Giocatori<\/h2><span class="sezione-nota"><span id="via-perche">Manca 1 giocatore<\/span><\/span>/, 'quanti mancano: in alto a destra di «Giocatori»');
  const scopa = salotto({ game: 'scopa' }, 'telefoni');
  const iRegole = scopa.indexOf('data-act="regole-tavolo"'), iVia = scopa.indexOf('data-act="via"');
  assert.ok(iRegole > 0 && iRegole < iVia, '«Regole» sopra «Via!»');
  assert.ok(!/sezione-nota">cambiate/.test(scopa), 'regole classiche: niente segno');
  const op = Object.entries(GAMES.scopa.rules.options).find(([, o]) => !o.advanced);
  const cambiata = salotto({ game: 'scopa', options: { [op[0]]: op[1].values.find((v) => JSON.stringify(v) !== JSON.stringify(op[1].default)) } }, 'telefoni');
  assert.match(cambiata, /<h2 class="sezione-titolo" id="sz-regole">Regole<\/h2><span class="sezione-nota">cambiate<\/span><button class="btn testo sezione-azione" type="button" data-act="regole-tavolo" aria-label="Tutte le regole">Tutte<\/button>/, 'regole cambiate: la parola accanto al titolo, mai solo un pallino');
  assert.ok(!/tondo-segno/.test(cambiata));
  // nel Cucù chi gira le carte a fine mano è una scelta del tavolo (regola: false), non una regola cambiata
  const girata = salotto({ game: 'cucu', n: 3, options: { girata: GAMES.cucu.rules.options.girata.values[1] } }, 'telefoni');
  assert.match(girata, /data-act="regole-tavolo"/);
  assert.ok(!/sezione-nota">cambiate/.test(girata), '«Ognuno gira la sua» da sola: niente «cambiate»');
  const conRegola = salotto({ game: 'cucu', n: 3, options: { girata: GAMES.cucu.rules.options.girata.values[1], vite: 5 } }, 'telefoni');
  assert.match(conRegola, /<span class="sezione-nota">cambiate<\/span>/, 'con una regola vera cambiata il segno torna');
  assert.match(salotto({ game: 'tombola', n: 1 }, 'telefoni'), /<span>Computer<\/span>/, 'Tombola: il computer c\'è (07/12)');
});

test('ospite: il gioco, chi c\'è, una riga di stato, le regole da leggere; niente via, niente TV', () => {
  const html = salotto({ me: 'g2', tv: 0 }, 'tv');
  assert.ok(!/data-act="via"/.test(html));
  assert.ok(!/data-act="cast"/.test(html));
  assert.ok(!/data-act="(bot|foglio-computer|dove)"/.test(html));
  assert.ok(!/data-act="cambia-gioco"/.test(html), 'il gioco lo cambia il capotavola');
  assert.ok(!/class="tondo[^"]*" [^>]*data-act="invita"/.test(html) && /class="pedina-tondo" data-act="invita"/.test(html), 'chi non è capotavola invita dal «+» del posto vuoto, non da un tondo in più');
  assert.match(html, /role="status">Anna dà il via alla partita\.</);
  assert.match(html, /data-act="regole"/);
  assert.match(html, /data-act="menu-tavolo"/);
});

test('ovale con le pedine (09 §4): corona, la propria pedina, i computer, i posti liberi con il «+»', () => {
  assert.equal(postiTavolo(GAMES.briscola.rules, 2), 4);
  assert.equal(postiTavolo(GAMES.scopone.rules, 1), 4);
  assert.equal(postiTavolo(GAMES.tombola.rules, 3), 4, 'tanti posti: chi c\'è più uno');
  assert.equal(postiTavolo(GAMES.tombola.rules, 12), 8, 'al massimo 8 pedine');
  const st = stato({ n: 3 });
  st.table.members.push({ id: 'b1', name: 'Pino', capo: false, on: true, seat: null, bot: 'bravo' });
  const html = pedineHTML(st, { posti: 4, code: 'ABCDE' });
  assert.equal(conta(html, /class="corona"/g), 1, 'una corona, sul capotavola');
  // backlog #15: «Cambia» scritto sulla propria pedina; il nome del pulsante comincia con la parola che si vede
  assert.match(html, /class="pedina-tondo g1 io" data-act="cambia-nome" aria-label="Cambia nome: tu, Anna, capotavola">[^]*?<span class="pedina-segno segno-cambia" aria-hidden="true">Cambia<\/span><\/button>/);
  assert.match(html, /data-act="foglio-computer" data-id="b1" aria-label="Pino, computer esperto: cambia livello o togli"/, 'il capotavola tocca il computer: livello e «Togli»');
  assert.equal(conta(html, /class="pedina vuota"/g), 0, 'quattro posti, quattro seduti');
  const due = pedineHTML(stato({ n: 2 }), { posti: 4, code: 'ABCDE' });
  assert.equal(conta(due, /class="pedina vuota"[^>]*>[^]*?data-act="invita" data-code="ABCDE" aria-label="Invita"/g), 2, 'due posti liberi: il «+» apre «Invita»');
  // il salotto sul telefono non ha più l'ovale: l'elenco di chi c'è e i posti liberi (scelta D3)
  const elenco = salotto({ n: 2 }, 'telefoni');
  assert.ok(!/class="ovale"/.test(elenco));
  assert.match(elenco, /<div class="elenco-posti" role="group" aria-label="Al tavolo: 2 persone">/);
  assert.equal(conta(elenco, /class="posto-riga/g), 4, 'due righe di persone e due posti liberi');
  assert.equal(conta(elenco, /class="posto-riga libero con-scelte"/g), 2);
  const ospite = stato({ n: 3, me: 'g2' });
  ospite.table.members.push({ id: 'b1', name: 'Pino', capo: false, on: true, seat: null, bot: 'bravo' });
  assert.ok(!/via-bot|foglio-computer/.test(pedineHTML(ospite, { posti: 4 })), 'l\'ospite non toglie i computer');
  const tanti = stato({ n: 1 });
  for (let i = 0; i < 11; i++) tanti.table.members.push(persona(`x${i}`, `Ospite ${i}`));
  const folla = pedineHTML(tanti, { posti: 8 });
  assert.equal(conta(folla, /<li class="pedina /g), 8, '7 pedine e «+N»');
  assert.match(folla, /aria-label="e altri 5">\+5</);
  for (const m of pedineHTML(stato({ n: 4 }), { posti: 4 }).matchAll(/left:([\d.]+)%;top:([\d.]+)%/g)){
    assert.ok(m[1] >= 9 && m[1] <= 91 && m[2] >= 7 && m[2] <= 93, `pedina dentro il tavolo: ${m[0]}`);
  }
});

test('elenco del salotto (scelta D3): chi è seduto, chi è pronto, chi sta entrando, chi è scollegato, il computer, i posti liberi', () => {
  const st = stato({ n: 4 });
  st.table.members[1].pronto = true;    // Bruno ha segnato «pronto»
  st.table.members[2].on = false;       // Carla ha perso il collegamento
  st.table.members.pop();               // Dario non c'è: un posto in meno
  st.table.members.push({ id: 'b1', name: 'Pino', capo: false, on: true, seat: null, bot: 'normale' });
  st.table.entrando = 1;                // un telefono collegato che non ha ancora il nome
  const html = elencoPosti(st, { posti: 5, code: 'ABCDE' });
  assert.match(html, /aria-label="Al tavolo: 4 persone"/);
  assert.equal(conta(html, /class="posto-riga/g), 5, 'quattro righe di persone e computer, una «sta entrando», niente posti liberi (5 posti)');
  assert.match(html, /data-k="mg1"[^>]*>[\s\S]*?<span class="solo-voce">\(tu\)<\/span>[\s\S]*?<small class="posto-ruolo">[\s\S]*?<span>Capotavola<\/span>[\s\S]*?data-act="cambia-nome"/, 'la tua riga: capotavola e «Cambia»');
  assert.match(html, /data-k="mg2"[\s\S]*?data-stato="pronto"[\s\S]*?<span>Pronto<\/span>/, 'Bruno è pronto');
  assert.match(html, /data-k="mg3"[\s\S]*?persona-segno segno-assente[\s\S]*?<span>Scollegato<\/span>/, 'Carla è scollegata, con lo stesso segno della partita e della TV');
  assert.match(html, /data-k="mb1"[\s\S]*?data-act="foglio-computer" data-id="b1"/, 'il computer: il livello (il suo foglio ha «Togli»)');
  assert.ok(!/data-act="via-bot"/.test(html), 'una sola azione per riga (ordine delle schermate, 09/12)');
  const visto = elencoPosti({ ...st, me: st.table.members[1] }, { posti: 5, code: 'ABCDE' });
  assert.match(visto, /data-k="mb1"[\s\S]*?persona-segno segno-bot/, 'gli altri leggono «Computer»');
  assert.match(html, /class="posto-riga entrando"[\s\S]*?data-stato="sta-entrando"[\s\S]*?<span>Sta entrando<\/span>/, 'chi sta entrando');
  assert.ok(!/data-stato="seduto"/.test(html), 'essere in elenco vuol dire essere seduti: nessuna parola in più');
  // chi è collegato senza nome occupa un posto libero finché non entra
  const meno = elencoPosti({ ...st, table: { ...st.table, entrando: 0 } }, { posti: 5, code: 'ABCDE' });
  assert.equal(conta(meno, /class="posto-riga libero con-scelte"/g), 1);
  const ospiteVede = elencoPosti({ ...st, me: st.table.members[1], table: { ...st.table, entrando: 0 } }, { posti: 5, code: 'ABCDE' });
  assert.match(ospiteVede, /class="posto-riga libero" data-k="v0"><button type="button" class="pedina-tondo" data-act="invita" data-code="ABCDE" aria-label="Posto libero: invita">/, 'per gli altri il «+» apre «Invita»');
  // l'ospite segna «pronto»; il capotavola no (decide lui il via)
  const ospite = stato({ n: 3, me: 'g2' });
  assert.match(lobbyHTML(r, ospite, gameInfo('briscola'), { modo: 'tv' }), /data-act="pronto" data-val="si" aria-pressed="false"[\s\S]*?<span>Sono pronto<\/span>/);
  ospite.table.members[1].pronto = true;
  assert.match(lobbyHTML(r, ospite, gameInfo('briscola'), { modo: 'tv' }), /data-act="pronto" data-val="no" aria-pressed="true"/, 'un secondo tocco toglie «pronto»');
  assert.ok(!/data-act="pronto"/.test(salotto({ n: 3 }, 'tv')), 'il capotavola non segna pronto');
});

test('ovale: chi è scollegato ha la pedina spenta e «Scollegato»; il computer il robot e «Computer» (backlog #6 e #13)', () => {
  const st = stato({ n: 3 });
  st.table.members[1].on = false;   // Bruno ha perso il collegamento
  st.table.members.push({ id: 'b1', name: 'Pino', capo: false, on: true, seat: null, bot: 'normale' });
  const html = pedineHTML(st, { posti: 4 });
  // il segno della persona (segnoPersona di dati.js): la stessa forma e lo stesso colore dei posti della partita e della
  // TV (.persona-segno.segno-assente, .segno-bot), sul bordo della pedina (.pedina-segno)
  assert.match(html, /<li class="pedina via" data-k="mg2"[^>]*><span class="pedina-tondo g2 assente" role="img" aria-label="Bruno, scollegato">B<\/span><span class="persona-segno segno-assente pedina-segno" aria-hidden="true"><span>Scollegato<\/span><\/span>/);
  assert.match(html, /aria-label="Pino, computer normale: cambia livello o togli">[^]*?<\/button><span class="persona-segno segno-bot pedina-segno" aria-hidden="true"><span>Computer<\/span><\/span><span class="pedina-nome" aria-hidden="true">Pino<\/span>/);
  const ospite = stato({ n: 3, me: 'g3' });
  ospite.table.members.push({ id: 'b1', name: 'Pino', capo: false, on: true, seat: null, bot: 'bravo' });
  assert.match(pedineHTML(ospite, { posti: 4 }), /<span class="pedina-tondo g4 bot" role="img" aria-label="Pino, computer bravo">[^]*?<\/span><span class="persona-segno segno-bot pedina-segno" aria-hidden="true"><span>Computer<\/span><\/span>/, 'anche chi non è capotavola legge «Computer»');
  assert.equal(conta(pedineHTML(stato({ n: 2 }), { posti: 4 }), /persona-segno/g), 0, 'chi è collegato non ha parole in più');
});

test('«Siete in 5: giocate a…» (backlog #14): fino a tre giochi che vanno con chi c’è, solo per il capotavola', () => {
  const cinque = stato({ n: 4 });
  cinque.table.members.push(persona('g5', 'Elena'));
  const giochi = giochiPerVoi(cinque);
  assert.ok(giochi.length > 0 && giochi.length <= 3, `da 1 a 3 giochi (${giochi.length})`);
  for (const x of giochi){
    const p = GAMES[x.id].rules.players;
    assert.ok(p.allowed ? p.allowed.includes(5) : p.min <= 5 && 5 <= p.max, `${x.id} si gioca in 5`);
  }
  assert.deepEqual(giochi.map((x) => x.id), ['scala-40', 'ramino', 'briscola-chiamata'], 'nell’ordine del catalogo, Classici prima del Natale');
  const html = lobbyHTML(r, cinque, gameInfo('briscola'), { modo: 'tv' });
  assert.match(html, /Siete troppi/);
  // i titoli delle sezioni non contano (ordine delle schermate, 09/12): nelle 20 parole ci stanno tutti e tre
  assert.deepEqual([...html.matchAll(/class="chip chip-proposta" data-act="gioco" data-id="([^"]+)">[^]*?<span>([^<]+)<\/span><\/button>/g)].map((m) => m[1]), ['scala-40', 'ramino', 'briscola-chiamata'], 'un tocco e il tavolo cambia gioco');
  assert.match(html, /<p class="proposte"><span class="solo-voce">Oppure giocate a<\/span>/);
  assert.ok(!/chip-proposta/.test(lobbyHTML(r, { ...cinque, me: cinque.table.members[1] }, gameInfo('briscola'), { modo: 'tv' })), 'solo il capotavola');
  assert.ok(!/chip-proposta/.test(salotto({ n: 2 }, 'tv')), 'il gioco va: niente proposte');
  // mancano giocatori: i posti vuoti hanno il computer, poi i giochi che vanno con chi c'è, se ci stanno nelle parole
  const scopone = salotto({ game: 'scopone', n: 2 }, 'telefoni');
  assert.match(scopone, /<span>Computer<\/span>/);
  assert.ok(!/aggiungi-computer/.test(scopone));
  const tombola = salotto({ game: 'tombola', n: 1 }, 'telefoni');
  assert.ok(!/chip-proposta/.test(tombola), 'da soli nessun gioco va senza computer');
  // i computer contano nei giochi che li hanno; negli altri il tavolo li toglie
  const conPc = stato({ n: 3 });
  conPc.table.members.push({ id: 'b1', name: 'Pino', capo: false, on: true, seat: null, bot: 'normale' }, { id: 'b2', name: 'Ugo', capo: false, on: true, seat: null, bot: 'normale' });
  const ids = giochiPerVoi(conPc, { max: 20 }).map((x) => x.id);
  assert.ok(ids.includes('scala-40') && ids.includes('tombola') && !ids.includes('scopa'), `in 3 persone e 2 computer: ${ids.join(', ')}`);
  // senza gioco: «Scegli il gioco» e i giochi che vanno
  const senza = lobbyHTML(r, stato({ n: 2, game: null }), null, { modo: 'tv' });
  assert.match(senza, /data-act="cambia-gioco">[^]*?Scegli il gioco[^]*?chip-proposta" data-act="gioco" data-id="briscola"/);
});

test('nomi con un tocco (backlog #15): Nonna, Nonno, Mamma, Papà, Zia, Zio, Ospite sopra il campo del nome', () => {
  assert.deepEqual([...NOMI_PRONTI], ['Nonna', 'Nonno', 'Mamma', 'Papà', 'Zia', 'Zio', 'Ospite']);
  const st = stato({ n: 1 }); st.me = null;
  const html = nomeHTML(r, st, gameInfo('briscola'));
  assert.deepEqual([...html.matchAll(/<button class="chip" type="button" data-act="nome-pronto" data-nome="([^"]+)">([^<]+)<\/button>/g)].map((m) => [m[1], m[2]]), NOMI_PRONTI.map((n) => [n, n]));
  assert.match(html, /<div class="nomi-pronti" role="group" aria-label="Nomi pronti">[^]*<\/div>\s*<input name="name"/, 'prima del campo: chi non vuole scrivere tocca un nome');
  // i titoli delle sezioni («Chi sei», «Al tavolo») non contano: ordinano, non spiegano (redesign/15)
  const p = parole(html.replace(/<h2 class="sezione-titolo"[^>]*>[\s\S]*?<\/h2>/g, ' ')).length;
  assert.ok(p <= 20, `nome: ${p} parole`);
});

test('il tavolo ha la scena del suo gioco: per il capotavola con «Cambia», per gli altri solo il nome; sul computer largo anche il codice QR', () => {
  const g = gameInfo('briscola'), capo = lobbyHTML(r, stato({ n: 1 }), g, { modo: 'telefoni' }), altro = lobbyHTML(r, stato({ me: 'g2', n: 2 }), g, { modo: 'telefoni' });
  for (const html of [capo, altro]) assert.match(html, /<div class="insegna" data-gioco="briscola"[^>]*><span class="insegna-scena" aria-hidden="true"><svg class="locandina lo-briscola"[\s\S]*<h1 class="insegna-nome">Briscola<\/h1>/);
  assert.match(capo, /data-act="cambia-gioco"/); assert.ok(!/data-act="cambia-gioco"/.test(altro));
  // il riquadro con il QR entra solo se main.js lo passa (computer largo), e mai contro il computer
  assert.ok(!/invita-qr/.test(capo)); assert.match(lobbyHTML(r, stato({ n: 1 }), g, { invito: '<i class="invita-qr"></i>' }), /invita-qr/);
  assert.ok(!/invita-qr/.test(lobbyHTML(r, stato({ n: 1 }), g, { contro: 'computer', invito: '<i class="invita-qr"></i>' })));
  // «Questo computer» ha l'icona del computer, «Questo telefono» quella del telefono
  assert.match(capo, /class="ico-telefono"[^>]*><svg[^>]*data-ico="telefono"[\s\S]*?class="ico-computer"[^>]*><svg[^>]*data-ico="computer"/);
});

test('parole del tavolo (09 §2): al massimo 20 su ogni schermata del telefono', () => {
  const casi = [['capo, TV da collegare', { n: 1 }, 'tv'], ['capo, TV collegata', { tv: 1, n: 3 }, 'tv'], ['capo, telefoni', { n: 1 }, 'telefoni'],
    ['ospite', { me: 'g2', n: 2 }, 'tv'], ['scopone, mancano 2', { game: 'scopone', n: 2 }, 'telefoni'], ['scopone da solo', { game: 'scopone', n: 1 }, 'telefoni'],
    ['contro il computer', { n: 1 }, 'tv', 'computer']];
  for (const [nome, opts, modo, contro] of casi){
    const st = stato(opts);
    const n = paroleTavolo(lobbyHTML(r, st, gameInfo(opts.game || 'briscola'), { modo, contro }), st);
    assert.ok(n <= 20, `${nome}: ${n} parole`);
  }
});

/** Un tavolo di n persone (Anna è il capotavola); bot: quanti computer in più; via: quanti scollegati (dal secondo). */
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Franco', 'Gina', 'Ivo'];
function tavoloDi(n, { game = 'briscola', bot = 0, via = 0, tv = 0 } = {}){
  const members = NOMI.slice(0, n).map((name, i) => ({ ...persona(`g${i + 1}`, name, i === 0), on: !(i >= 1 && i <= via) }));
  for (let i = 0; i < bot; i++) members.push({ id: `b${i}`, name: ['Nonna Ada', 'Zio Gino'][i], capo: false, on: true, seat: null, bot: 'normale' });
  return { table: { code: r.code, game, phase: 'salotto', played: 0, tv, options: {}, members }, me: members[0] };
}
/** Le parole che contano per il tetto (09 §2.5): senza i nomi di chi è al tavolo, le iniziali delle pedine e i segni
 *  accanto al nome («Computer», «Scollegato»), che dicono chi siede come il nome. */
function paroleSenzaNomi(html, st){
  const tolti = new Set(st.table.members.flatMap((m) => [...m.name.split(' '), m.name[0]]));
  // le scelte della partita in vista (G18) sono valori («Al meglio di 3»), non contano come i numeri con l'icona
  // «Questo computer» e «Questo telefono» sono la stessa pillola: se ne vede una sola (lato.css, html.largo)
  return parole(html.replace(/<span class="nome-computer">[^<]*<\/span>/g, ' ').replace(/<span class="persona-segno[^"]*"[^>]*><span>[^<]*<\/span><\/span>/g, ' ').replace(/<div class="scelte-rapide[^"]*"[\s\S]*?<\/div>/g, ' ').replace(/<h2 class="sezione-titolo"[^>]*>[\s\S]*?<\/h2>|<h1 class="insegna-nome">[^<]*<\/h1>/g, ' ')).filter((w) => !tolti.has(w));
}
test('parole del tavolo con tante persone (09 §2.5): le proposte stanno nelle 20 parole', () => {
  for (const [n, game, modo, x] of [[5, 'briscola', 'tv'], [5, 'briscola', 'telefoni'], [7, 'briscola', 'tv'], [7, 'scopone', 'tv'], [8, 'briscola', 'tv'],
    [7, 'briscola', 'tv', { via: 3 }], [3, 'scopone', 'tv', { bot: 0 }], [2, 'tressette', 'tv', { bot: 1, via: 1 }], [1, 'scopone', 'tv']]){
    const st = tavoloDi(n, { game, ...x });
    const html = lobbyHTML(r, st, gameInfo(game), { modo });
    const p = paroleSenzaNomi(html, st).filter((w) => w !== 'ABCDE');
    assert.ok(p.length <= 20, `${n} ${game} ${modo} ${JSON.stringify(x || {})}: ${p.length} parole (${p.join(' ')})`);
  }
  // in sette alla Briscola: «Siete troppi: si gioca in 2, 3 o 4» è lunga, ma i titoli delle sezioni non contano;
  // il Traversone (da 3 a 8, fra i Classici) viene prima dei giochi di Natale
  const sette = tavoloDi(7);
  const html = lobbyHTML(r, sette, gameInfo('briscola'), { modo: 'tv' });
  assert.deepEqual([...html.matchAll(/chip-proposta" data-act="gioco" data-id="([^"]+)"/g)].map((m) => m[1]), ['traversone', 'tombola', 'cucu']);
  // il codice del tavolo in alto non conta (cinque lettere da dire a voce), come i nomi
  assert.equal(paroleTavolo(html, sette), paroleSenzaNomi(html, sette).filter((w) => w !== 'ABCDE').length);
  // in cinque Scala 40 (due parole) e Ramino stanno nelle parole libere
  assert.deepEqual([...lobbyHTML(r, tavoloDi(5), gameInfo('briscola'), { modo: 'tv' }).matchAll(/chip-proposta" data-act="gioco" data-id="([^"]+)"/g)].map((m) => m[1]), ['scala-40', 'ramino', 'briscola-chiamata']);
  // il conto della pagina è quello della prova: i segni delle persone non contano, «Cambia» sì
  const conSegni = tavoloDi(3, { game: 'scopone', bot: 1, via: 1 });
  const ovale = pedineHTML(conSegni, { posti: 4 });
  assert.equal(conta(ovale, /class="persona-segno /g), 2, '«Scollegato» e «Computer» sull’ovale');
  assert.equal(paroleTavolo(ovale, conSegni), 1, 'resta «Cambia»');
  assert.equal(TETTO_TAVOLO, 20);
  // giochiPerVoi con le parole: un nome che non ci sta lascia il posto al gioco dopo
  assert.deepEqual(giochiPerVoi(sette, { parole: 1 }).map((x) => x.id), ['traversone']);
  assert.deepEqual(giochiPerVoi(sette, { max: 4, parole: 5 }).map((x) => x.id), ['traversone', 'tombola', 'cucu', 'cavadduzzu']);   // «Sette e mezzo» e «Mercante in fiera» (3 parole) non ci stanno, «Cavadduzzu» sì
  assert.deepEqual(giochiPerVoi(sette, { max: 4, parole: 6 }).map((x) => x.id), ['traversone', 'tombola', 'cucu', 'sette-e-mezzo']);
});

const { cambiaGiocoHTML } = await import('../../apps/hub/src/menu-tavolo.js');
// una riga: la carta, il nome, la nota (il computer o il motivo) e i dati del gioco solo per l'occhio
const righe = (html) => [...html.matchAll(/<button type="button" class="gioco-riga(?: con-nota)?" data-act="gioco" data-id="([^"]+)" (disabled)?>[\s\S]*?<b>[^<]+<\/b>(<span class="dati-riga gioco-riga-dati" aria-hidden="true">[\s\S]*?<\/span><\/span>)?(?:<span class="gioco-riga-nota">([\s\S]*?)<\/span>)?<\/button>/g)]
  .map((m) => ({ id: m[1], off: !!m[2], testo: visibile(m[4] || '').replace(/\s+/g, ' ').trim(), dati: !!m[3] }));
test('cambia gioco (S27): il catalogo, prima i giochi che vanno, gli altri spenti con il motivo', () => {
  const st = stato({ n: 3 });
  st.table.phase = 'fine';
  const fuori = new Date(2026, 5, 15), feste = new Date(2026, 11, 22);
  const tv = righe(cambiaGiocoHTML({ st, oggi: fuori }));
  assert.equal(gameInfo(righe(cambiaGiocoHTML({ st, oggi: feste }))[0].id).categoria, 'natale', 'nelle feste il Natale è in cima (22/12)');
  assert.ok(!tv.some((x) => x.id === 'briscola'), 'il gioco di adesso non c\'è');
  const primoSpento = tv.findIndex((x) => x.off);
  assert.ok(primoSpento < 0 || tv.slice(primoSpento).every((x) => x.off), 'gli spenti stanno in fondo');
  for (const gruppo of [tv.filter((x) => !x.off), tv.filter((x) => x.off)]){
    const cat = gruppo.map((x) => gameInfo(x.id).categoria);
    assert.ok(cat.indexOf('natale') < 0 || cat.slice(cat.indexOf('natale')).every((c) => c !== 'classici'), 'Classici prima del Natale e dei giochi da tavolo');
  }
  assert.equal(tv.find((x) => x.id === 'scopone').testo, 'con il computer', 'in 3 a Scopone: il computer prende il posto');
  assert.match(cambiaGiocoHTML({ st }), /data-id="scopone" >[\s\S]*?<span class="gioco-riga-nota"><svg[^>]*data-ico="bot"/, '«con il computer» con l\'icona del computer');
  assert.equal(tv.find((x) => x.id === 'tombola').testo, '', 'un gioco che va non ha nota (niente ✓)');
  assert.ok(tv.every((x) => x.dati), 'ogni riga ha persone e minuti, solo per l\'occhio');
  assert.ok(tv.find((x) => x.id === 'tombola' && !x.off), 'Tombola va in 3');
  const due = righe(cambiaGiocoHTML({ st: stato({ n: 1 }) }));
  assert.deepEqual(due.find((x) => x.id === 'mercante-in-rete'), { id: 'mercante-in-rete', off: true, testo: 'Mancano 2 giocatori', dati: true }, 'da solo: Mercante in fiera (senza computer) spento con il motivo, con le parole del salotto');
  assert.equal(due.find((x) => x.id === 'tombola').testo, 'con il computer', 'da solo: la Tombola va con il computer (07/12)');
  assert.ok(due.filter((x) => !x.off).every((x) => gameInfo(x.id).computer || gameInfo(x.id).solo), 'da solo vanno i giochi con il computer e quelli da soli');
  assert.equal(tv.find((x) => x.id === 'solitario').testo, 'Si gioca da soli', 'in 3 il Solitario è spento con il motivo');
  assert.match(salotto({ played: 1 }, 'telefoni'), /class="chip chip-gioco" type="button" data-act="cambia-gioco" aria-label="Cambia gioco: Briscola"/, 'nel tavolo il chip del gioco apre il foglio');
});

const { livelloHTML } = await import('../../apps/hub/src/menu-tavolo.js');
test('il computer seduto (studio «Dove e contro chi»): tre livelli con una riga, quello in uso segnato, «Togli»', () => {
  const html = livelloHTML({ id: 'b1', name: 'Nonna Ada', bot: 'bravo' });
  assert.match(html, /<h2 id="foglio-computer-titolo">[\s\S]*?<span>Nonna Ada<\/span><\/h2>/);
  assert.deepEqual([...html.matchAll(/aria-checked="(true|false)" data-act="bot-livello" data-id="b1" data-val="([a-z]+)" aria-label="[^".]+\. ([^"]+)"><span class="forza" aria-hidden="true">(?:<i(?: class="si")?><\/i>){3}<\/span><b>([^<]+)<\/b>/g)].map((m) => [m[2], m[1], m[4], m[3]]),
    [['facile', 'false', 'Facile', 'Sbaglia spesso.'], ['normale', 'false', 'Normale', 'Gioca bene.'], ['bravo', 'true', 'Esperto', 'Ricorda le carte già uscite.']]);
  assert.match(html, /data-act="via-bot" data-id="b1">[\s\S]*?<span>Togli<\/span>/);
});

const { menuTavoloHTML } = await import('../../apps/hub/src/menu-tavolo.js');
const { iniziataHTML } = await import('../../apps/hub/src/salotto.js');
const voci = (html) => [...html.matchAll(/data-act="([a-z-]+)"[^>]*>(?:<svg[\s\S]*?<\/svg>)?<span>([^<]*(?:<b>[^<]*<\/b>[^<]*)?)<\/span>|<legend>(?:<span>)?([^<]+)(?:<\/span>[\s\S]*?)?<\/legend>|<span class="riga-nome">([^<]+)<\/span>|<summary>[\s\S]*?<span>([^<]+)<\/span><\/summary>/g)]
  .map((m) => (m[1] ? `${m[1]}:${m[2].replace(/<\/?b>/g, '')}` : m[3] || m[4] || m[5]));
test('menu «⋯» (S20): niente TV fissa; «Ricollega la TV» solo con la TV e solo se la TV manca', () => {
  const st = stato({ tv: 1 });
  st.table.phase = 'partita';
  assert.deepEqual(voci(menuTavoloHTML({ code: 'ABCDE', st, modo: 'tv', oggi: new Date(2026, 5, 1) })),
    ['regole:Regole', 'invita:Invita', 'Reazioni sulla TV', 'foglio-voce:Voce', 'interrompi:Interrompi la partita', 'Conferma la carta', 'Suoni', 'lingua:English', 'Il tuo mazzo', 'esci:Lascia il tavolo'], 'prima «Il tavolo», poi «Questo telefono», «Lascia il tavolo» in fondo (redesign/15)');
  // il gioco e il codice una volta sola, nel titolo (le voci non li ripetono); il codice si legge lettera per lettera
  const titolo = menuTavoloHTML({ code: 'ABCDE', st, modo: 'tv' }).match(/<h2 id="menu-tavolo-titolo"[\s\S]*?<\/h2>/)[0];
  assert.match(titolo, /class="titolo-tavolo"><span class="carta[^"]*"[^>]*aria-hidden="true"[\s\S]*?<span>Briscola<\/span><span class="dato dato-codice"><span aria-hidden="true">ABCDE<\/span>/, 'la carta del gioco (solo per l\'occhio), il nome, il codice');
  assert.match(titolo, /<span class="solo-voce">codice del tavolo A B C D E<\/span>/);
  assert.equal(conta(menuTavoloHTML({ code: 'ABCDE', st, modo: 'tv' }), /ABCDE/g), 2, 'il codice nel titolo e nel data-code di «Invita», non nel testo');
  st.table.tv = 0;
  assert.match(menuTavoloHTML({ code: 'ABCDE', st, modo: 'tv' }), /data-act="cast"[^>]*>[\s\S]*?<span>Ricollega la TV<\/span>/);
  assert.ok(!/data-act="(cast|ferma-tv)"/.test(menuTavoloHTML({ code: 'ABCDE', st, modo: 'telefoni' })), 'con i telefoni niente TV');
  st.table.phase = 'salotto';
  assert.ok(!/data-act="cast"/.test(menuTavoloHTML({ code: 'ABCDE', st, modo: 'tv' })), 'nel salotto c\'è già «Collega la TV»');
  assert.ok(!/data-act="regole"/.test(menuTavoloHTML({ code: 'ABCDE', st, modo: 'tv' })), 'nel salotto «Regole» è sul tavolo: nel menu no (ridondanze)');
  st.table.phase = 'partita';
  const ospite = stato({ me: 'g2' }); ospite.table.phase = 'partita';
  assert.ok(!/interrompi/.test(menuTavoloHTML({ code: 'ABCDE', st: ospite, modo: 'tv' })), 'Interrompi solo per il capotavola');
});
// la tovaglia del tavolo (studio «Le tovaglie di Desco», 10/12/2026): il capotavola la sceglie dal menu, nelle feste
test('menu «⋯»: la tovaglia (Verde o Natale) la sceglie il capotavola, solo nelle feste', () => {
  const st = stato({ tv: 1 }); st.table.phase = 'partita'; st.table.tovaglia = 'natale';
  const dicembre = new Date(2026, 11, 10), epifania = new Date(2027, 0, 6), dopo = new Date(2027, 0, 7);
  const html = menuTavoloHTML({ code: 'ABCDE', st, modo: 'tv', oggi: dicembre });
  assert.ok(voci(html).includes('Tovaglia'), 'nella sezione «Il tavolo»');
  assert.match(html, /aria-checked="false" data-act="tovaglia" data-val="verde">Verde<\/button>/);
  assert.match(html, /aria-checked="true" data-act="tovaglia" data-val="natale">Natale<\/button>/, 'la scelta in uso è segnata');
  assert.ok(html.indexOf('Tovaglia') < html.indexOf('Questo telefono'), 'vale per tutto il tavolo, non solo per questo telefono');
  assert.match(menuTavoloHTML({ code: 'ABCDE', st, modo: 'tv', oggi: epifania }), /data-act="tovaglia"/, 'fino all\'Epifania');
  assert.ok(!/data-act="tovaglia"/.test(menuTavoloHTML({ code: 'ABCDE', st, modo: 'tv', oggi: dopo })), 'fuori stagione c\'è solo il verde: niente scelta');
  const ospite = stato({ me: 'g2' }); ospite.table.phase = 'partita';
  assert.ok(!/data-act="tovaglia"/.test(menuTavoloHTML({ code: 'ABCDE', st: ospite, modo: 'tv', oggi: dicembre })), 'solo il capotavola');
});
test('arrivato a partita iniziata (S17, R11): una sola uscita, «Torna all\'inizio»', () => {
  const st = stato({ me: null }); st.table.phase = 'partita'; st.me = null;
  const html = iniziataHTML(r, st, gameInfo('briscola'), { nome: 'Pino' });
  assert.equal(conta(html, /href="#\/"/g), 1);
  assert.match(html, /<a class="btn testo" href="#\/">Torna all’inizio<\/a>/);
  // chi entrerà: «Entri come» scritto (valutazione dopo l'unione, 13), poi la pedina, il nome e «tu»
  assert.match(html, /<p class="nota chi-sei"><span class="chi-sei-parola">Entri come<\/span><span class="persona io">[\s\S]*?<span class="persona-nome">Pino <span class="persona-tu">tu<\/span><\/span><\/span><button[^>]*data-act="cambia-nome" aria-label="Cambia il tuo nome">Cambia</);
  assert.match(html, /aria-label="Regole di Briscola">[\s\S]*?<span>Regole<\/span>/, 'il gioco è nella barra: il pulsante dice «Regole», il nome intero lo dice al lettore');
});
test('movimento dell\'hub (08 §7.3): niente animazioni infinite, «chiama» una volta sola con transform', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const f of ['menu.css', 'salotto.css', 'trasmissione.css']){
    const css = await readFile(new URL(`../../apps/hub/src/${f}`, import.meta.url), 'utf8');
    assert.ok(!/infinite/.test(css), `${f}: animazione infinita`);
    assert.ok(!/galleggia/.test(css), `${f}: galleggia`);
  }
  const tx = await readFile(new URL('../../apps/hub/src/trasmissione.css', import.meta.url), 'utf8');
  assert.match(tx, /\.btn-tv\.invito \{ animation: chiama [^;]* 1; \}/);
  assert.match(tx, /@keyframes chiama \{ 50% \{ transform: scale\(1\.04\); \} \}/);
});
test('CSS dell\'hub per i browser delle TV (Chromium 94-108): niente annidamento, :has, color-mix, zoom, light-dark()', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const f of ['tokens.css', 'base.css', 'menu.css', 'salotto.css', 'componenti.css', 'gesti.css']){
    const css = (await readFile(new URL(`../../apps/hub/src/${f}`, import.meta.url), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [re, cosa] of [[/:has\(/, ':has'], [/color-mix\(/, 'color-mix'], [/light-dark\(/, 'light-dark()'], [/(^|[;{\s])zoom\s*:/, 'zoom'],
      [/@container|\bcqw\b|@layer/, 'container/layer'], [/(^|[;{\s])(translate|scale|rotate)\s*:/, 'translate/scale/rotate separati'], [/\{[^}]*\{/, 'annidamento']]){
      assert.ok(!re.test(css.replace(/@media[^{]*\{/g, '').replace(/@keyframes[^{]*\{([^{}]*\{[^}]*\})*[^}]*\}/g, '').replace(/@supports[^{]*\{/g, '').replace(/@font-face/g, '')), `${f}: ${cosa}`);
    }
  }
});

test('«Il capotavola diventa…»: lo stesso giocatore che sceglie il tavolo, il primo collegato (table.js, #4)', () => {
  const st = stato({ n: 4 });
  st.table.members[1].on = false;   // Bruno è scollegato
  assert.equal(altroCapo(st).name, 'Carla');
  for (const m of st.table.members.slice(1)) m.on = false;
  assert.equal(altroCapo(st).name, 'Bruno', 'nessuno collegato: il primo giocatore vero');
  assert.equal(altroCapo(stato({ n: 1 })), null);
});

// 01-voce-degli-utenti.md, voce 28: il ritmo scelto dal capotavola lo vedono tutti; si scrive solo quando è «calmo»
// (normale è quello di sempre). È un'impostazione del tavolo, come il mazzo: un dato con la parola, non un'etichetta di
// stato (il tono «ok» vuol dire «va, è aperto», come «TV collegata» accanto). Il capotavola lo sceglie nel foglio delle
// regole.
test('ritmo «calmo»: il dato «Ritmo calmo» nella riga di stato, per l\'ospite e per il capotavola; niente con «normale»', async () => {
  const { ritmoHTML, RITMO_NOTA } = await import('../../apps/hub/src/regole.js');
  const calmo = (me, tv = 0) => { const st = stato({ me }); st.table.ritmo = 'calmo'; st.table.tv = tv; return lobbyHTML(r, st, gameInfo('briscola'), { modo: 'tv' }); };
  // ordine delle schermate (09/12): il ritmo è una riga della sezione «Regole», «Ritmo · Calmo», per tutti
  const RIGA = /<p class="voce-regola ferma"><span class="voce-etichetta">Ritmo<\/span><span class="voce-valore">Calmo<\/span><\/p>/g;
  for (const me of ['g1', 'g2']){
    const html = calmo(me);
    assert.equal(conta(html, RIGA), 1, `${me}: una volta`);
    assert.ok(html.indexOf('voce-etichetta">Ritmo') > html.indexOf('id="sz-regole"'), `${me}: nella sezione «Regole»`);
    assert.equal(conta(salotto({ me }, 'tv'), /voce-etichetta">Ritmo|Ritmo calmo|dato-ritmo/g), 0, `${me}: con il ritmo di sempre niente`);
  }
  // il capotavola con la TV collegata: «TV collegata» è la pillola di «Dove si vede il tavolo», nessuna etichetta verde
  const conTv = calmo('g1', 1);
  assert.equal(conta(conTv, /tono-ok/g), 0, 'nessuna etichetta verde: la TV collegata sta nella pillola');
  assert.match(conTv, /<span>TV collegata<\/span>/);
  // le pillole del capotavola: due scelte, una sola accesa, «Di solito» su Normale, la nota che dice che cosa cambia
  const p = ritmoHTML('calmo');
  assert.match(p, /<legend><span>Ritmo<\/span><button class="punto-i"/);
  assert.match(p, /aria-checked="false" data-act="ritmo" data-val="normale"><span>Normale<\/span>/);
  assert.match(p, /aria-checked="true" data-act="ritmo" data-val="calmo"><span>Calmo<\/span><\/button>/);
  assert.ok(p.includes(RITMO_NOTA));
  assert.match(ritmoHTML(), /aria-checked="true" data-act="ritmo" data-val="normale"/);
});

test('la partita in vista prima del via (G18): le scelte di base come etichette; il capotavola le cambia con un tocco', () => {
  const st = tavoloDi(2, { game: 'briscola' });
  const capo = lobbyHTML(r, st, gameInfo('briscola'), { modo: 'tv' });
  // Briscola: una scelta di base, «Quante smazzate?»; di solito al meglio di 3, il tocco passa a 5
  assert.match(capo, /<div class="scelte-rapide voci-regole" role="group" aria-label="La partita"><button type="button" class="voce-regola" data-k="sr-partita" data-opt="partita" data-val="5" aria-label="Quante smazzate\? Al meglio di 3\. Tocca per cambiare"><span class="voce-etichetta">Quante smazzate\?<\/span><span class="voce-valore">Al meglio di 3<\/span>[\s\S]*?<\/button><\/div>/, 'una riga: l\'etichetta a sinistra, il valore a destra (ordine delle schermate, 09/12)');
  assert.ok(capo.indexOf('scelte-rapide') < capo.indexOf('data-act="via"'), 'prima di «Via!»');
  // dall'ultimo valore si torna al primo
  const ultimo = lobbyHTML(r, { ...st, table: { ...st.table, options: { partita: 5 } } }, gameInfo('briscola'), { modo: 'tv' });
  assert.match(ultimo, /data-opt="partita" data-val="1"[^>]*>[\s\S]*?<span class="voce-valore">Al meglio di 5<\/span>/);
  // le regole avanzate (in tre: quale due si toglie) non sono etichette: restano nel foglio «Regole»
  assert.ok(!/data-opt="dueTolto"/.test(lobbyHTML(r, tavoloDi(3, { game: 'briscola' }), gameInfo('briscola'), { modo: 'tv' })));
  // chi non è capotavola le legge e non le tocca
  const altro = lobbyHTML(r, { ...st, me: { ...st.me, capo: false, id: st.table.members[1].id } }, gameInfo('briscola'), { modo: 'tv' });
  assert.match(altro, /<p class="voce-regola ferma" data-k="sr-partita"><span class="voce-etichetta">Quante smazzate\?<\/span><span class="voce-valore">Al meglio di 3<\/span><\/p>/);
  assert.ok(!/data-opt=/.test(altro));
});

test('tavoli grandi: con otto persone il capotavola può ancora invitare o sedere un computer, fino al massimo del gioco', () => {
  const con = (game, n) => { const members = Array.from({ length: n }, (_, i) => persona(`g${i + 1}`, `N${i + 1}`, !i)); return elencoPosti({ table: { code: r.code, game, phase: 'salotto', played: 0, options: {}, members }, me: members[0] }, { posti: postiTavolo(GAMES[game].rules, n), code: 'ABCDE' }); };
  for (const n of [8, 12, 19]) assert.equal(conta(con('cucu', n), /data-act="bot"/g), 1, `Cucù in ${n}`);
  assert.equal(conta(con('cucu', 20), /data-act="bot"/g), 0, 'il tavolo è pieno');
  assert.equal(conta(con('briscola', 4), /data-act="bot"/g), 0);
});

test('tavolo del Quiz: gli argomenti sono tutti in vista per primi, uno scelto; chi non è capotavola legge la riga', async () => {
  const st = { table: { code: 'ABCDE', game: 'quiz', phase: 'salotto', options: { categoria: 'sport' }, tv: 0, members: [{ id: 'a', name: 'Anna', capo: true, on: true }, { id: 'b', name: 'Bruno', on: true }] }, me: { id: 'a', capo: true } };
  const r = { code: 'ABCDE' };
  const html = lobbyHTML(r, st, gameInfo('quiz'));
  const valori = [...html.matchAll(/data-opt="categoria" data-val="&quot;([a-z]+)&quot;"/g)].map((x) => x[1]);
  assert.deepEqual(valori, GAMES.quiz.rules.options.categoria.values);
  assert.equal((html.match(/class="argomento[^>]*aria-checked="true"[^>]*data-k="arg-sport"/g) || []).length, 1);
  assert.equal((html.match(/aria-checked="true"[^>]*data-opt="categoria"/g) || []).length, 1);
  assert.ok(html.indexOf('sz-vetrina') < html.indexOf('sz-giocatori'));
  // la difficoltà sta in una riga sola, sopra gli argomenti, ed è quella di partenza
  assert.deepEqual([...html.matchAll(/data-opt="difficolta" data-val="&quot;([a-z]+)&quot;"/g)].map((x) => x[1]), GAMES.quiz.rules.options.difficolta.values);
  assert.match(html, /aria-checked="true" data-k="arg-crescente"/);
  assert.ok(html.indexOf('sz-vetrina-difficolta') < html.indexOf('sz-vetrina-categoria'));
  assert.equal(nomeVetrina(GAMES.quiz.rules, { categoria: 'storia', difficolta: 'difficile' }), 'Storia · Difficile');
  assert.equal(nomeVetrina(GAMES.quiz.rules, { categoria: 'tutte', difficolta: 'crescente' }), '');
  assert.ok(!html.includes('data-k="sr-categoria"'), 'non è anche una riga fra le regole');
  const ospite = lobbyHTML(r, { ...st, me: { id: 'b', capo: false } }, gameInfo('quiz'));
  assert.ok(!ospite.includes('data-opt="categoria"'));
  assert.match(ospite, /sr-categoria"><span class="voce-etichetta">Argomento<\/span><span class="voce-valore">Sport</);
  assert.ok(!lobbyHTML(r, { ...st, table: { ...st.table, game: 'briscola', options: {} } }, gameInfo('briscola')).includes('sz-vetrina'));
});
