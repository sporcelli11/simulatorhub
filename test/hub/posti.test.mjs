// Prove dei posti al tavolo sul telefono e sulla TV (01-voce-degli-utenti.md §6.1): «Coppie al tavolo» (backlog 3:
// «Noi» e «Loro» nell'ovale, «Scambia» del capotavola, le coppie sulla TV) e «Riprendi il tuo posto» (backlog 11:
// «Eri seduto qui?» per chi arriva a partita iniziata, il codice del posto nel menu «⋯» solo per chi siede lì).
// Gli stati vengono dal tavolo vero (table.js): la vista è quella che il server manda a ognuno.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES as games } from '../../games/index.js';
import { gameInfo } from '../../games/catalog.js';

globalThis.location ??= { host: 'desco.example', origin: 'https://desco.example', pathname: '/' };
globalThis.document ??= { documentElement: { dataset: {}, requestFullscreen(){} } };
const { createTable, handle, stateFor } = await import('../../services/table/src/table.js');
const { lobbyHTML, iniziataHTML, postiDaRiprendere, latiCoppie, paroleTavolo, TETTO_TAVOLO } = await import('../../apps/hub/src/salotto.js');
const { tvSalottoHTML } = await import('../../apps/hub/src/tv-salotto.js');
const { menuTavoloHTML, codicePostoHTML } = await import('../../apps/hub/src/menu-tavolo.js');

const r = { code: 'ABCDE' };
const key = (n) => `chiave-del-telefono-${n}`.padEnd(24, 'x');
async function tavolo(names, { game = 'briscola', bot = 0 } = {}){
  const table = createTable('ABCDE', 1000);
  const atts = [];
  for (const [i, name] of names.entries()){
    const att = { role: 'p' };
    assert.ok((await handle(table, att, { t: 'ciao', name, key: key(i) }, { games, now: 1000 })).ok);
    atts.push(att);
  }
  if (game) assert.ok((await handle(table, atts[0], { t: 'gioco', game }, { games, now: 1000 })).ok);
  for (let i = 0; i < bot; i++) assert.ok((await handle(table, atts[0], { t: 'bot', level: 'normale' }, { games, now: 1000 })).ok);
  return { table, atts };
}
const online = (table, ...fuori) => new Set(table.members.filter((m) => !m.bot && !fuori.includes(m.id)).map((m) => m.id));
const vista = (table, att, fuori = []) => stateFor(table, att, { games, online: online(table, ...fuori) });
const conta = (html, re) => (html.match(re) || []).length;
/** Il testo che si vede: senza icone, senza il testo per il lettore di schermo e senza attributi. */
const visibile = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<span class="solo-voce">[^<]*<\/span>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
/** Le pedine dell'ovale nell'ordine in cui si disegnano: in alto a sinistra, in alto a destra, in basso a destra, in basso a sinistra. */
const pedine = (html) => [...html.matchAll(/<li class="pedina [^"]*" data-k="m([^"]+)"/g)].map((m) => m[1]);

test('coppie nel salotto: «Noi» e «Loro» al centro dell’ovale, la tua coppia a sinistra; «Scambia» solo per il capotavola', async () => {
  const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno'], { bot: 2 });
  const [c1, c2] = table.members.filter((m) => m.bot).map((m) => m.id);
  const st = vista(table, anna);
  assert.deepEqual(st.table.coppie, [[anna.id, bruno.id], [c1, c2]]);
  const html = lobbyHTML(r, st, gameInfo('briscola'), { modo: 'tv' });
  assert.match(html, /<section class="ovale a-coppie"/);
  assert.match(html, /<div class="ovale-coppie"><span class="coppia-etichetta" aria-hidden="true">Noi<\/span><button class="chip chip-scambia" type="button" data-act="scambia-coppie" aria-pressed="false">Scambia<\/button><span class="coppia-etichetta" aria-hidden="true">Loro<\/span>/);
  assert.match(html, /<span class="solo-voce">Noi: Anna e Bruno\. Loro: [^<]+ e [^<]+\.<\/span>/, 'le coppie intere al lettore di schermo');
  assert.deepEqual(pedine(html), [anna.id, c1, c2, bruno.id], 'Anna e Bruno a sinistra, i computer a destra');
  assert.ok(!/class="ovale-centro"/.test(html), 'al centro le coppie al posto di quanti sono seduti (un dato una volta)');
  // Bruno vede la stessa coppia come «Noi», senza «Scambia»
  const suo = lobbyHTML(r, vista(table, bruno), gameInfo('briscola'), { modo: 'tv', scambio: { primo: null } });
  assert.match(suo, /<span class="coppia-etichetta" aria-hidden="true">Noi<\/span><span class="coppia-etichetta" aria-hidden="true">Loro<\/span>/);
  assert.ok(!/data-act="(scambia-coppie|coppia)"/.test(suo), 'chi non è capotavola non scambia');
  // il capotavola in coppia con un computer: la sua coppia resta «Noi»
  assert.ok((await handle(table, anna, { t: 'coppie', coppie: [[c1, bruno.id], [anna.id, c2]] }, { games })).ok);
  assert.deepEqual(latiCoppie(vista(table, anna), vista(table, anna).table.coppie), { noi: [anna.id, c2], loro: [c1, bruno.id] });
  assert.deepEqual(pedine(lobbyHTML(r, vista(table, anna), gameInfo('briscola'), { modo: 'tv' })), [anna.id, c1, bruno.id, c2]);
});

test('coppie nel salotto: niente coppie fuori dai giochi a coppie in quattro', async () => {
  for (const [game, names, bot] of [['briscola', ['Anna', 'Bruno'], 1], ['rubamazzo', ['Anna', 'Bruno'], 2], ['briscola', ['Anna', 'Bruno'], 0]]){
    const { table, atts: [anna] } = await tavolo(names, { game, bot });
    const st = vista(table, anna);
    assert.equal(st.table.coppie, undefined, `${game} in ${table.members.length}`);
    const html = lobbyHTML(r, st, gameInfo(game), { modo: 'tv' });
    assert.ok(!/ovale-coppie|scambia-coppie/.test(html));
    assert.match(html, /class="elenco-posti"/, "fuori dai giochi a coppie c'è l'elenco di chi c'è, non l'ovale");
  }
});

test('«Scambia»: ogni pedina si sceglie (niente «Cambia» né «Togli»), la riga dice che cosa toccare; le parole restano nel tetto', async () => {
  const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno'], { bot: 2 });
  const st = vista(table, anna);
  const [c1] = table.members.filter((m) => m.bot).map((m) => m.id);
  const prima = lobbyHTML(r, st, gameInfo('briscola'), { modo: 'tv', scambio: { primo: null } });
  assert.match(prima, /<ul class="membri pedine scambia">/);
  assert.equal(conta(prima, /data-act="coppia"/g), 4, 'quattro pedine da toccare');
  assert.ok(!/data-act="(cambia-nome|via-bot|foglio-computer)"/.test(prima), 'mentre scambia, la pedina non cambia il nome e non toglie il computer');
  assert.match(prima, /data-act="coppia" data-id="[^"]+" aria-pressed="false" aria-label="Scambia te"/);
  assert.match(prima, new RegExp(`data-act="coppia" data-id="${bruno.id}" aria-pressed="false" aria-label="Scambia Bruno"`));
  assert.match(prima, /aria-label="Scambia [^"]+ \(computer\)"/);
  assert.match(prima, /data-act="scambia-coppie" aria-pressed="true">Scambia</);
  assert.match(prima, /<span class="sezione-nota"><span id="via-perche"><span class="nota-scambia">Tocca due posti<\/span>/);
  const dopo = lobbyHTML(r, st, gameInfo('briscola'), { modo: 'tv', scambio: { primo: c1 } });
  assert.match(dopo, new RegExp(`class="pedina-tondo g3 bot scelta" data-act="coppia" data-id="${c1}" aria-pressed="true"`));
  assert.equal(conta(dopo, /aria-pressed="true" aria-label="Scambia/g), 1, 'una sola pedina scelta');
  assert.match(dopo, /<span class="nota-scambia">Tocca l’altro posto<\/span>/);
  for (const html of [lobbyHTML(r, st, gameInfo('briscola'), { modo: 'tv' }), prima, dopo, lobbyHTML(r, st, gameInfo('briscola'), { modo: 'telefoni' })]){
    assert.ok(paroleTavolo(html, st) <= TETTO_TAVOLO, `${paroleTavolo(html, st)} parole: ${visibile(html)}`);
  }
  // a partita iniziata «Scambia» non c'è più
  assert.ok((await handle(table, anna, { t: 'via' }, { games })).ok);
  const inPartita = lobbyHTML(r, vista(table, anna), gameInfo('briscola'), { modo: 'tv', scambio: { primo: null } });
  assert.ok(!/data-act="(scambia-coppie|coppia)"/.test(inPartita));
});

test('coppie sulla TV: due riquadri e «contro» tra i due, i nomi di chi gioca con chi (niente «Noi» sulla TV)', async () => {
  const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno'], { bot: 2 });
  const st = stateFor(table, { role: 'tv' }, { games, online: online(table), tvs: 1 });
  const html = tvSalottoHTML(r, st);
  assert.match(html, /<h2>Al tavolo<\/h2><div class="tv-coppie"><ul class="membri tv-membri tv-coppia">/);
  const coppie = [...html.matchAll(/<ul class="membri tv-membri tv-coppia">([\s\S]*?)<\/ul>/g)].map((m) => [...m[1].matchAll(/data-k="m([^"]+)"/g)].map((x) => x[1]));
  assert.deepEqual(coppie, st.table.coppie);
  assert.deepEqual(coppie[0], [anna.id, bruno.id]);
  assert.match(html, /<\/ul><p class="tv-contro">contro<\/p><ul/);
  assert.ok(!/>Noi<|>Loro</.test(html));
  assert.equal(conta(html, /class="tv-seduto/g), 4, 'ognuno una volta sola');
  // in tre alla Briscola: la lista di sempre
  const tre = await tavolo(['Anna', 'Bruno'], { bot: 1 });
  const solo = tvSalottoHTML(r, stateFor(tre.table, { role: 'tv' }, { games, online: online(tre.table), tvs: 1 }));
  assert.ok(!/tv-coppie|tv-contro/.test(solo));
  assert.match(solo, /<h2>Al tavolo<\/h2><ul class="membri tv-membri">/);
});

/** Briscola a 4: Anna (capotavola), Bruno, Zia e un computer; la partita è iniziata e Zia ha perso il collegamento. */
async function conZiaScollegata(){
  const { table, atts } = await tavolo(['Anna', 'Bruno', 'Zia'], { bot: 1 });
  assert.ok((await handle(table, atts[0], { t: 'via' }, { games })).ok);
  return { table, atts, zia: atts[2] };
}

test('«Eri già a questo tavolo?»: a partita iniziata, chi arriva vede i posti scollegati (non i computer né chi è collegato) e il codice del posto', async () => {
  const { table, zia } = await conZiaScollegata();
  const nuovo = { role: 'p' };
  const st = vista(table, nuovo, [zia.id]);
  assert.deepEqual(postiDaRiprendere(st), [{ id: zia.id, nome: 'Zia', colore: 3, animale: undefined }]);
  const html = iniziataHTML(r, st, gameInfo('briscola'), { nome: 'Zia' });
  assert.match(html, /<h2 id="riprendi-titolo" class="riprendi-titolo">Eri già a questo tavolo\?<\/h2>/);
  assert.equal(conta(html, /data-act="riprendi"/g), 1, 'un solo posto da riprendere');
  assert.match(html, new RegExp(`<button type="button" class="riprendi-posto" data-act="riprendi" data-id="${zia.id}" data-k="r${zia.id}"><span class="persona assente">[\\s\\S]*?<span class="persona-nome">Zia</span><span class="persona-segno segno-assente"><span>Scollegato</span>`));
  assert.match(html, /<form class="riprendi-codice" data-form="codice-posto" novalidate><label class="campo"><span>Codice del posto<\/span>\s*<input name="codice" inputmode="numeric" pattern="\[0-9\]\*" maxlength="4" autocomplete="off"><\/label>/);
  assert.match(html, /<button class="bt vetro" type="submit"><svg[^>]*data-ico="entra"[\s\S]*?<span>Riprendi<\/span><\/button>/);
  assert.ok(!/\b\d{4}\b/.test(visibile(html)), 'nessun codice nella pagina di chi arriva');
  // in attesa del capotavola: lo stato e chi decide, niente pulsanti
  const attesa = iniziataHTML(r, st, gameInfo('briscola'), { nome: 'Zia', attesa: true });
  assert.match(attesa, /<p class="nota con-segni" role="status"><span class="stato-etichetta tono-attenzione" data-stato="attesa">[\s\S]*?In attesa[\s\S]*?<span>Decide Anna<\/span><\/p>/);
  assert.ok(!/data-act="riprendi"|data-form="codice-posto"/.test(attesa));
  // tutti collegati, o la partita non è iniziata: niente «Eri seduto qui?»
  assert.ok(!/riprendi/.test(iniziataHTML(r, vista(table, nuovo), gameInfo('briscola'), { nome: 'Pino' })));
  assert.deepEqual(postiDaRiprendere({ ...st, table: { ...st.table, phase: 'fine' } }), []);
});

test('codice del posto nel menu «⋯»: solo sul telefono di chi siede, solo in partita, le cifre una per una al lettore di schermo', async () => {
  const { table, atts: [anna, bruno], zia } = await conZiaScollegata();
  const sua = vista(table, anna);
  assert.match(sua.me.codice, /^\d{4}$/);
  const menu = menuTavoloHTML({ code: 'ABCDE', st: sua, modo: 'tv' });
  assert.ok(menu.includes(codicePostoHTML(sua.me.codice)));
  assert.match(menu, new RegExp(`<p class="voce-posto-riga"><span>Codice del posto<button class="punto-i"[^>]*><span aria-hidden="true">i</span></button></span><span class="dato dato-codice"><span aria-hidden="true">${sua.me.codice}</span><span class="solo-voce">${[...sua.me.codice].join(' ')}</span></span></p>`));
  assert.match(menu, /data-info="Se cambi telefono, usa questo codice per riprendere il tuo posto al tavolo\."/, 'la spiegazione sta dietro la «i»');
  // il menu di Bruno ha il codice di Bruno, mai quello di Anna; la TV e chi arriva non hanno codici
  const di = vista(table, bruno);
  const suo = menuTavoloHTML({ code: 'ABCDE', st: di, modo: 'tv' });
  assert.ok(suo.includes(di.me.codice) && !suo.includes(sua.me.codice));
  assert.ok(!menuTavoloHTML({ code: 'ABCDE', st: vista(table, { role: 'p' }, [zia.id]), modo: 'tv' }).includes('Codice del posto'));
  // nel salotto (prima o dopo la partita) il codice non c'è
  assert.ok(!menuTavoloHTML({ code: 'ABCDE', st: { ...sua, table: { ...sua.table, phase: 'salotto' } }, modo: 'tv' }).includes('Codice del posto'));
});
