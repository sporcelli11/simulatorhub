// Prove del tavolo sul telefono prima della partita (PL-A, 08 S10-S14, 09 §4): l'ovale con le pedine (corona, la
// propria pedina, i computer, i posti liberi con il «+»), «Collega la TV» che si chiude con table.tv, il secondo gioco
// senza passi, quanti mancano in parole nella riga di stato, Invita · Regole · Computer, «Via!», e le parole contate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../../games/index.js';
import { gameInfo } from '../../games/catalog.js';

globalThis.location ??= { host: 'tavolata.example', origin: 'https://tavolata.example', pathname: '/' };
const { lobbyHTML, elencoPosti, mancano, postiTavolo, pedineHTML, altroCapo, giochiPerVoi, nomeHTML, NOMI_PRONTI, paroleTavolo, TETTO_TAVOLO } = await import('../../apps/hub/src/salotto.js');

const r = { code: 'ABCDE' };
const persona = (id, name, capo = false) => ({ id, name, capo, on: true, seat: null, bot: null });
function stato({ game = 'briscola', tv = 0, played = 0, n = 2, me = 'g1', options = {} } = {}){
  const members = [persona('g1', 'Anna', true), persona('g2', 'Bruno'), persona('g3', 'Carla'), persona('g4', 'Dario')].slice(0, n);
  return { table: { code: r.code, game, phase: 'salotto', played, tv, options, members }, me: members.find((m) => m.id === me) };
}
const salotto = (opts, modo) => lobbyHTML(r, stato(opts), gameInfo(opts.game || 'briscola'), { modo });
const conta = (html, re) => (html.match(re) || []).length;
/** Il testo che si vede: senza icone, senza il testo per il lettore di schermo (.solo-voce) e senza attributi. */
const visibile = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<span class="solo-voce">[^<]*<\/span>/g, ' ').replace(/<[^>]+>/g, ' ');
/** Le parole (09 §2): pezzi con almeno una lettera; «2», «4» e «!» non sono parole. */
const parole = (html) => visibile(html).split(/\s+/).filter((t) => /\p{L}/u.test(t));

test('con la TV (S10, S11): «Collega la TV» una volta, poi «TV collegata»; il codice e il QR stanno in cima (scelta D3) e sulla TV', () => {
  const html = salotto({ tv: 0 }, 'tv');
  assert.equal(conta(html, /data-act="cast"/g), 1, 'la TV compare una volta sola (R1)');
  assert.match(html, /class="bt btn-tv\s*"[^>]*data-act="cast"[^>]*>[\s\S]*?<span>Collega la TV<\/span>/);
  assert.ok(!/tel-tv/.test(html), 'niente pulsante TV nella barra (R1)');
  assert.ok(!/invita-qr/.test(html), 'il foglio con il QR si apre solo con i telefoni');
  assert.match(html, /class="pannello-codice"[\s\S]*?class="pannello-qr"[\s\S]*?class="pannello-lettere" aria-hidden="true">ABCDE</, 'scelta D3: il codice e il QR in cima al salotto, anche con la TV');
  assert.match(html, /<span class="solo-voce">Codice del tavolo: A B C D E<\/span>/, 'il lettore di schermo legge il codice lettera per lettera');
  assert.match(html, /data-act="condividi" data-code="ABCDE"/, '«Invita» condivide il link');
  const dopo = salotto({ tv: 1 }, 'tv');
  assert.ok(!/data-act="cast"/.test(dopo), 'con la TV collegata il passo si chiude');
  assert.match(dopo, /class="stato" id="via-perche" role="status"><span class="stato-etichetta tono-ok" data-stato="tv-collegata"><svg[^>]*data-ico="tv"[\s\S]*?<span>TV collegata<\/span>/, '«TV collegata» è l’etichetta di stato con la TV');
});

test('con i telefoni (S11): niente TV; «Invita» apre il foglio con codice grande, QR e link', async () => {
  const html = salotto({ n: 1 }, 'telefoni');
  assert.ok(!/data-act="cast"/.test(html));
  assert.match(html, /class="bt invita-bt" type="button" data-act="invita" data-code="ABCDE">[\s\S]*?<span>Invita<\/span>/, '«Invita» nel pannello del codice (scelta D3)');
  assert.equal(conta(html, /<span>Invita<\/span>/g), 1, '«Invita» una volta sola');
  assert.equal(conta(salotto({ n: 2 }, 'telefoni'), /<span>Invita<\/span>/g), 1, 'in due: ancora una volta sola, nel pannello (non più tra i tondi)');
  const { invitaHTML } = await import('../../apps/hub/src/menu-tavolo.js');
  const foglio = invitaHTML('ABCDE');
  assert.match(foglio, /invita-qr/);
  assert.match(foglio, /class="invita-codice"><b aria-hidden="true">ABCDE<\/b>/, 'il codice grande, solo per l\'occhio');
  assert.match(foglio, /<span class="solo-voce">Codice del tavolo: A B C D E, su [^<]*<\/span>/, 'il lettore di schermo legge il codice lettera per lettera');
  assert.match(foglio, /data-act="condividi" data-code="ABCDE"/);
});

test('il secondo gioco salta la preparazione (S14)', () => {
  const tv = salotto({ tv: 1, played: 1, n: 4 }, 'tv');
  assert.ok(!/data-act="cast"/.test(tv), 'niente passo della TV');
  assert.match(tv, /id="via-perche" role="status"><span class="stato-etichetta tono-ok" data-stato="tv-collegata">/);
  assert.equal(visibile(tv.match(/<p class="stato"[\s\S]*?<\/p>/)[0]).replace(/\s+/g, ' ').trim(), 'TV collegata');
  assert.match(tv, /data-act="via"\s*>/, '«Via!» pronto');
  const tel = salotto({ played: 2, n: 3 }, 'telefoni');
  assert.ok(!/class="bt" type="button" data-act="invita"/.test(tel), 'in tre niente «Invita» grande');
  const senzaTv = salotto({ tv: 0, played: 1 }, 'tv');
  assert.match(senzaTv, /data-act="cast"/, 'se la TV non c\'è più, il passo torna');
});

test('chi manca in parole (S12) nella riga di stato; Regole (S13) e Computer sopra «Via!»', () => {
  const rb = GAMES.briscola.rules, rs = GAMES.scopone.rules;
  assert.equal(mancano(rb, 1), 'Manca 1 giocatore');
  assert.equal(mancano(rb, 2), '');
  assert.equal(mancano(rs, 2), 'Mancano 2 giocatori');
  assert.match(mancano(rb, 5), /^Siete troppi: si gioca/);
  const solo = salotto({ n: 1 }, 'tv');
  assert.match(solo, /data-act="via" disabled aria-describedby="via-perche"/);
  assert.match(solo, /id="via-perche" role="status"><span class="dato"><svg[^>]*data-ico="persone"[\s\S]*?<span>Manca 1 giocatore<\/span>/, 'quanti mancano: le persone e le parole');
  assert.match(solo, /data-act="foglio-computer"/, '«Computer» dove il gioco lo ha');
  const scopa = salotto({ game: 'scopa' }, 'telefoni');
  const iRegole = scopa.indexOf('data-act="regole-tavolo"'), iVia = scopa.indexOf('data-act="via"');
  assert.ok(iRegole > 0 && iRegole < iVia, '«Regole» sopra «Via!»');
  assert.ok(!/tondo-nota/.test(scopa), 'regole classiche: niente segno');
  const op = Object.entries(GAMES.scopa.rules.options).find(([, o]) => !o.advanced);
  const cambiata = salotto({ game: 'scopa', options: { [op[0]]: op[1].values.find((v) => JSON.stringify(v) !== JSON.stringify(op[1].default)) } }, 'telefoni');
  assert.match(cambiata, /data-act="regole-tavolo"\s*>[\s\S]*?<span>Regole<\/span><small class="tondo-nota">cambiate<\/small><\/button>/, 'regole cambiate: la parola sotto il tondo, mai solo un pallino');
  assert.ok(!/tondo-segno/.test(cambiata));
  // nel Cucù chi gira le carte a fine mano è una scelta del tavolo (regola: false), non una regola cambiata
  const girata = salotto({ game: 'cucu', n: 3, options: { girata: GAMES.cucu.rules.options.girata.values[1] } }, 'telefoni');
  assert.match(girata, /data-act="regole-tavolo"/);
  assert.ok(!/tondo-nota/.test(girata), '«Ognuno gira la sua» da sola: niente «cambiate»');
  const conRegola = salotto({ game: 'cucu', n: 3, options: { girata: GAMES.cucu.rules.options.girata.values[1], vite: 5 } }, 'telefoni');
  assert.match(conRegola, /<small class="tondo-nota">cambiate<\/small>/, 'con una regola vera cambiata il segno torna');
  assert.ok(!/data-act="foglio-computer"/.test(salotto({ game: 'tombola' }, 'telefoni')), 'Tombola: niente computer');
});

test('ospite: il gioco, chi c\'è, una riga di stato, le regole da leggere; niente via, niente TV', () => {
  const html = salotto({ me: 'g2', tv: 0 }, 'tv');
  assert.ok(!/data-act="via"/.test(html));
  assert.ok(!/data-act="cast"/.test(html));
  assert.ok(!/data-act="(bot|foglio-computer)"/.test(html));
  assert.ok(!/data-act="cambia-gioco"/.test(html), 'il gioco lo cambia il capotavola');
  assert.match(html, /role="status">Pronti: il via lo dà Anna</);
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
  const html = pedineHTML(st, { posti: 4, modo: 'telefoni', code: 'ABCDE' });
  assert.equal(conta(html, /class="corona"/g), 1, 'una corona, sul capotavola');
  // backlog #15: «Cambia» scritto sulla propria pedina; il nome del pulsante comincia con la parola che si vede
  assert.match(html, /class="pedina-tondo g1 io" data-act="cambia-nome" aria-label="Cambia nome: tu, Anna, capotavola">[^]*?<span class="pedina-segno segno-cambia" aria-hidden="true">Cambia<\/span><\/button>/);
  assert.match(html, /data-act="via-bot" data-id="b1" aria-label="Togli Pino \(computer bravo\)"/, 'il capotavola toglie il computer toccandolo');
  assert.equal(conta(html, /class="pedina vuota"/g), 0, 'quattro posti, quattro seduti');
  const due = pedineHTML(stato({ n: 2 }), { posti: 4, modo: 'telefoni', code: 'ABCDE' });
  assert.equal(conta(due, /class="pedina vuota"[^>]*>[^]*?data-act="invita" data-code="ABCDE" aria-label="Invita"/g), 2, 'due posti liberi: il «+» invita');
  assert.equal(conta(pedineHTML(stato({ n: 2 }), { posti: 4, modo: 'tv', code: 'ABCDE' }), /data-act="condividi"/g), 2, 'con la TV il «+» condivide il link');
  // il salotto sul telefono non ha più l'ovale: l'elenco di chi c'è e i posti liberi (scelta D3)
  const elenco = salotto({ n: 2 }, 'telefoni');
  assert.ok(!/class="ovale"/.test(elenco));
  assert.match(elenco, /<section class="elenco-posti" aria-label="Al tavolo: 2 persone">/);
  assert.equal(conta(elenco, /class="posto-riga/g), 4, 'due righe di persone e due posti liberi');
  assert.equal(conta(elenco, /class="posto-riga libero"/g), 2);
  const ospite = stato({ n: 3, me: 'g2' });
  ospite.table.members.push({ id: 'b1', name: 'Pino', capo: false, on: true, seat: null, bot: 'bravo' });
  assert.ok(!/via-bot/.test(pedineHTML(ospite, { posti: 4 })), 'l\'ospite non toglie i computer');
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
  const html = elencoPosti(st, { posti: 5, modo: 'telefoni', code: 'ABCDE' });
  assert.match(html, /aria-label="Al tavolo: 4 persone"/);
  assert.equal(conta(html, /class="posto-riga/g), 5, 'quattro righe di persone e computer, una «sta entrando», niente posti liberi (5 posti)');
  assert.match(html, /data-k="mg1"[^>]*>[\s\S]*?<span class="solo-voce">\(tu\)<\/span>[\s\S]*?<small class="posto-ruolo">[\s\S]*?<span>Capotavola<\/span>[\s\S]*?data-act="cambia-nome"/, 'la tua riga: capotavola e «Cambia»');
  assert.match(html, /data-k="mg2"[\s\S]*?data-stato="pronto"[\s\S]*?<span>Pronto<\/span>/, 'Bruno è pronto');
  assert.match(html, /data-k="mg3"[\s\S]*?persona-segno segno-assente[\s\S]*?<span>Scollegato<\/span>/, 'Carla è scollegata, con lo stesso segno della partita e della TV');
  assert.match(html, /data-k="mb1"[\s\S]*?persona-segno segno-bot[\s\S]*?data-act="via-bot" data-id="b1"/, 'il computer si toglie');
  assert.match(html, /class="posto-riga entrando"[\s\S]*?data-stato="sta-entrando"[\s\S]*?<span>Sta entrando<\/span>/, 'chi sta entrando');
  assert.ok(!/data-stato="seduto"/.test(html), 'essere in elenco vuol dire essere seduti: nessuna parola in più');
  // chi è collegato senza nome occupa un posto libero finché non entra
  const meno = elencoPosti({ ...st, table: { ...st.table, entrando: 0 } }, { posti: 5, modo: 'tv', code: 'ABCDE' });
  assert.equal(conta(meno, /class="posto-riga libero"/g), 1);
  assert.match(meno, /data-act="condividi" data-code="ABCDE" aria-label="Posto libero: invita"/, 'con la TV il «+» condivide il link');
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
  assert.match(html, /aria-label="Togli Pino \(computer normale\)">[^]*?<\/button><span class="persona-segno segno-bot pedina-segno" aria-hidden="true"><span>Computer<\/span><\/span><span class="pedina-nome" aria-hidden="true">Pino<\/span>/);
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
  assert.deepEqual(giochi.map((x) => x.id), ['scala-40', 'tombola', 'cucu'], 'nell’ordine del catalogo, Classici prima del Natale');
  const html = lobbyHTML(r, cinque, gameInfo('briscola'), { modo: 'tv' });
  assert.match(html, /Siete troppi/);
  assert.deepEqual([...html.matchAll(/class="chip chip-proposta" data-act="gioco" data-id="([^"]+)">[^]*?<span>([^<]+)<\/span><\/button>/g)].map((m) => m[1]), ['scala-40', 'tombola', 'cucu'], 'un tocco e il tavolo cambia gioco');
  assert.match(html, /<p class="proposte"><span class="solo-voce">Oppure giocate a<\/span>/);
  assert.ok(!/aggiungi-computer/.test(html), 'troppi: niente computer');
  assert.ok(!/chip-proposta/.test(lobbyHTML(r, { ...cinque, me: cinque.table.members[1] }, gameInfo('briscola'), { modo: 'tv' })), 'solo il capotavola');
  assert.ok(!/chip-proposta|aggiungi-computer/.test(salotto({ n: 2 }, 'tv')), 'il gioco va: niente proposte');
  // mancano giocatori: «Aggiungi il computer» se il gioco lo ha, poi i giochi che vanno con chi c'è
  const scopone = salotto({ game: 'scopone', n: 2 }, 'telefoni');
  assert.match(scopone, /<button class="bt vetro aggiungi-computer" type="button" data-act="bot" data-val="normale"><svg[^>]*data-ico="bot"[^]*?<span>Aggiungi il computer<\/span><\/button>/);
  assert.deepEqual([...scopone.matchAll(/chip-proposta" data-act="gioco" data-id="([^"]+)"/g)].map((m) => m[1]), ['briscola', 'scopa', 'burraco']);
  const tombola = salotto({ game: 'tombola', n: 1 }, 'telefoni');
  assert.ok(!/aggiungi-computer/.test(tombola), 'Tombola: niente computer');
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
  assert.ok(parole(html).length <= 20, `nome: ${parole(html).length} parole`);
});

test('parole del tavolo (09 §2): al massimo 20 su ogni schermata del telefono', () => {
  const casi = [['capo, TV da collegare', { n: 1 }, 'tv'], ['capo, TV collegata', { tv: 1, n: 3 }, 'tv'], ['capo, telefoni', { n: 1 }, 'telefoni'],
    ['ospite', { me: 'g2', n: 2 }, 'tv'], ['scopone, mancano 2', { game: 'scopone', n: 2 }, 'telefoni']];
  for (const [nome, opts, modo] of casi){
    const p = parole(salotto(opts, modo));
    assert.ok(p.length <= 20, `${nome}: ${p.length} parole (${p.join(' ')})`);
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
  return parole(html.replace(/<span class="persona-segno[^"]*"[^>]*><span>[^<]*<\/span><\/span>/g, ' ')).filter((w) => !tolti.has(w));
}
test('parole del tavolo con tante persone (09 §2.5): le proposte stanno nelle 20 parole', () => {
  for (const [n, game, modo, x] of [[5, 'briscola', 'tv'], [5, 'briscola', 'telefoni'], [7, 'briscola', 'tv'], [7, 'scopone', 'tv'], [8, 'briscola', 'tv'],
    [7, 'briscola', 'tv', { via: 3 }], [3, 'scopone', 'tv', { bot: 0 }], [2, 'tressette', 'tv', { bot: 1, via: 1 }], [1, 'scopone', 'tv']]){
    const st = tavoloDi(n, { game, ...x });
    const html = lobbyHTML(r, st, gameInfo(game), { modo });
    const p = paroleSenzaNomi(html, st);
    assert.ok(p.length <= 20, `${n} ${game} ${modo} ${JSON.stringify(x || {})}: ${p.length} parole (${p.join(' ')})`);
  }
  // in sette alla Briscola: «Siete troppi: si gioca in 2, 3 o 4» è lunga, i giochi dopo Tombola e Cucù non ci stanno
  // più (Sette e mezzo, Mercante in rete: tre parole ciascuno); prima erano 22 parole
  const sette = tavoloDi(7);
  const html = lobbyHTML(r, sette, gameInfo('briscola'), { modo: 'tv' });
  assert.deepEqual([...html.matchAll(/chip-proposta" data-act="gioco" data-id="([^"]+)"/g)].map((m) => m[1]), ['tombola', 'cucu']);
  assert.deepEqual(paroleSenzaNomi(html, sette), ['Briscola', 'ABCDE', 'Invita', 'Capotavola', 'Cambia', 'Siete', 'troppi:', 'si', 'gioca', 'in', 'o', 'Tombola', 'Cucù', 'Collega', 'la', 'TV', 'Regole', 'Computer', 'Via!']);
  // in cinque i nomi dei tre giochi stanno nelle parole libere
  assert.deepEqual([...lobbyHTML(r, tavoloDi(5), gameInfo('briscola'), { modo: 'tv' }).matchAll(/chip-proposta" data-act="gioco" data-id="([^"]+)"/g)].map((m) => m[1]), ['scala-40', 'tombola', 'cucu']);
  // il conto della pagina è quello della prova: i segni delle persone non contano, «Cambia» sì
  const conSegni = tavoloDi(3, { game: 'scopone', bot: 1, via: 1 });
  const ovale = pedineHTML(conSegni, { posti: 4 });
  assert.equal(conta(ovale, /class="persona-segno /g), 2, '«Scollegato» e «Computer» sull’ovale');
  assert.equal(paroleTavolo(ovale, conSegni), 1, 'resta «Cambia»');
  assert.equal(paroleTavolo(lobbyHTML(r, sette, gameInfo('briscola'), { modo: 'tv' }), sette), 19);
  assert.equal(TETTO_TAVOLO, 20);
  // giochiPerVoi con le parole: un nome che non ci sta lascia il posto al gioco dopo
  assert.deepEqual(giochiPerVoi(sette, { parole: 1 }).map((x) => x.id), ['tombola']);
  assert.deepEqual(giochiPerVoi(sette, { parole: 4 }).map((x) => x.id), ['tombola', 'cucu']);
  assert.deepEqual(giochiPerVoi(sette, { parole: 5 }).map((x) => x.id), ['tombola', 'cucu', 'sette-e-mezzo']);
});

const { cambiaGiocoHTML } = await import('../../apps/hub/src/menu-tavolo.js');
// una riga: la carta, il nome, la nota (il computer o il motivo) e i dati del gioco solo per l'occhio
const righe = (html) => [...html.matchAll(/<button type="button" class="gioco-riga(?: con-nota)?" data-act="gioco" data-id="([^"]+)" (disabled)?>[\s\S]*?<b>[^<]+<\/b>(<span class="dati-riga gioco-riga-dati" aria-hidden="true">[\s\S]*?<\/span><\/span>)?(?:<span class="gioco-riga-nota">([\s\S]*?)<\/span>)?<\/button>/g)]
  .map((m) => ({ id: m[1], off: !!m[2], testo: visibile(m[4] || '').replace(/\s+/g, ' ').trim(), dati: !!m[3] }));
test('cambia gioco (S27): il catalogo del modo, prima i giochi che vanno, gli altri spenti con il motivo', () => {
  const st = stato({ n: 3 });
  st.table.phase = 'fine';
  const tv = righe(cambiaGiocoHTML({ st, modo: 'tv' }));
  assert.ok(!tv.some((x) => x.id === 'briscola'), 'il gioco di adesso non c\'è');
  const primoSpento = tv.findIndex((x) => x.off);
  assert.ok(primoSpento < 0 || tv.slice(primoSpento).every((x) => x.off), 'gli spenti stanno in fondo');
  for (const gruppo of [tv.filter((x) => !x.off), tv.filter((x) => x.off)]){
    const cat = gruppo.map((x) => gameInfo(x.id).categoria);
    assert.ok(cat.indexOf('natale') < 0 || cat.slice(cat.indexOf('natale')).every((c) => c === 'natale'), 'Classici prima del Natale');
  }
  assert.equal(tv.find((x) => x.id === 'scopone').testo, 'con il computer', 'in 3 a Scopone: il computer prende il posto');
  assert.match(cambiaGiocoHTML({ st, modo: 'tv' }), /data-id="scopone" >[\s\S]*?<span class="gioco-riga-nota"><svg[^>]*data-ico="bot"/, '«con il computer» con l\'icona del computer');
  assert.equal(tv.find((x) => x.id === 'tombola').testo, '', 'un gioco che va non ha nota (niente ✓)');
  assert.ok(tv.every((x) => x.dati), 'ogni riga ha persone e minuti, solo per l\'occhio');
  assert.ok(tv.find((x) => x.id === 'tombola' && !x.off), 'Tombola va in 3');
  const due = righe(cambiaGiocoHTML({ st: stato({ n: 1 }), modo: 'telefoni' }));
  assert.deepEqual(due.find((x) => x.id === 'tombola'), { id: 'tombola', off: true, testo: 'Manca 1 giocatore', dati: true }, 'da solo: Tombola spenta con il motivo, con le parole del salotto');
  const pc = righe(cambiaGiocoHTML({ st: stato({ n: 1 }), modo: 'computer' }));
  assert.equal(pc.length, 8, 'contro il computer: gli altri 8 giochi con il computer');
  assert.ok(pc.every((x) => !x.off && gameInfo(x.id).computer));
  assert.match(salotto({ played: 1 }, 'telefoni'), /class="chip chip-gioco" type="button" data-act="cambia-gioco" aria-label="Briscola: cambia gioco"/, 'nel tavolo il chip del gioco apre il foglio');
});

const { computerHTML } = await import('../../apps/hub/src/menu-tavolo.js');
test('foglio Computer (09 §4): tre livelli, il conto dei posti, spento a tavolo pieno', () => {
  const html = computerHTML(stato({ n: 2 }));
  assert.deepEqual([...html.matchAll(/data-act="bot" data-val="([a-z]+)"\s*>/g)].map((m) => m[1]), ['facile', 'normale', 'bravo']);
  assert.match(html, /class="computer-conta" role="status"><span class="dato"><svg[^>]*data-ico="persone"[\s\S]*?<span>2 di 4 posti<\/span>/, 'i posti con la parola, mai «2 di 4»');
  const pieno = computerHTML(stato({ n: 4 }));
  assert.equal(conta(pieno, /data-act="bot"[^>]*disabled/g), 3);
  assert.match(pieno, /data-stato="pieno"><span aria-hidden="true">Pieno<\/span><span class="solo-voce">Tavolo pieno<\/span>/, 'tavolo pieno: l\'etichetta di stato');
});

const { menuTavoloHTML } = await import('../../apps/hub/src/menu-tavolo.js');
const { iniziataHTML } = await import('../../apps/hub/src/salotto.js');
const voci = (html) => [...html.matchAll(/data-act="([a-z-]+)"[^>]*>(?:<svg[\s\S]*?<\/svg>)?<span>([^<]*(?:<b>[^<]*<\/b>[^<]*)?)<\/span>|<legend>([^<]+)<\/legend>|<summary>[\s\S]*?<span>([^<]+)<\/span><\/summary>/g)]
  .map((m) => (m[1] ? `${m[1]}:${m[2].replace(/<\/?b>/g, '')}` : m[3] || m[4]));
test('menu «⋯» (S20): niente TV fissa; «Ricollega la TV» solo con la TV e solo se la TV manca', () => {
  const st = stato({ tv: 1 });
  st.table.phase = 'partita';
  assert.deepEqual(voci(menuTavoloHTML({ code: 'ABCDE', st, modo: 'tv' })),
    ['regole:Regole', 'condividi:Invita', 'Conferma la carta', 'Annulla la carta', 'Suoni', 'Il tuo mazzo', 'esci:Lascia il tavolo', 'interrompi:Interrompi la partita']);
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
  st.table.phase = 'partita';
  const ospite = stato({ me: 'g2' }); ospite.table.phase = 'partita';
  assert.ok(!/interrompi/.test(menuTavoloHTML({ code: 'ABCDE', st: ospite, modo: 'tv' })), 'Interrompi solo per il capotavola');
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
  for (const me of ['g1', 'g2']){
    const html = calmo(me);
    assert.equal(conta(html, /Ritmo calmo/g), 1, `${me}: una volta`);
    assert.match(html, /<span class="dato dato-ritmo"><span>Ritmo calmo<\/span><\/span>/);
    assert.doesNotMatch(html, /stato-etichetta[^>]*>(?:(?!<\/span><\/span>).)*Ritmo calmo/, `${me}: non è un'etichetta di stato`);
    assert.equal(conta(salotto({ me }, 'tv'), /Ritmo calmo|dato-ritmo/g), 0, `${me}: con il ritmo di sempre niente`);
  }
  // il capotavola con la TV collegata: «TV collegata» resta l'unica etichetta verde della riga
  const riga = calmo('g1', 1).match(/<p class="stato" id="via-perche" role="status">([\s\S]*?)<\/p>/)[1];
  assert.equal(conta(riga, /tono-ok/g), 1, riga);
  assert.match(riga, /data-stato="tv-collegata"[\s\S]*<span class="dato dato-ritmo">/);
  // l'ospite: la frase e il dato sono due frasi anche per il lettore di schermo
  assert.match(calmo('g2'), /role="status">Pronti: il via lo dà Anna<span class="solo-voce">\.<\/span><span class="dato dato-ritmo">/);
  // le pillole del capotavola: due scelte, una sola accesa, «Di solito» su Normale, la nota che dice che cosa cambia
  const p = ritmoHTML('calmo');
  assert.match(p, /<legend>Ritmo<\/legend>/);
  assert.match(p, /aria-checked="false" data-act="ritmo" data-val="normale"><span>Normale<\/span>/);
  assert.match(p, /aria-checked="true" data-act="ritmo" data-val="calmo"><span>Calmo<\/span><\/button>/);
  assert.ok(p.includes(RITMO_NOTA));
  assert.match(ritmoHTML(), /aria-checked="true" data-act="ritmo" data-val="normale"/);
});
