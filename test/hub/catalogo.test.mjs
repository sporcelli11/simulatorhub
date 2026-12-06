// Prove del catalogo, delle regole scritte e della pagina d'inizio (PL-A): i Classici vengono sempre prima del
// Natale in ogni data, ogni gioco ha i campi e la guida, niente parole di denaro, le scelte delle regole leggono
// label, names, help, advanced e when con valori di riserva.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATALOG, giocabili, giochiDi, gameInfo, durataTesto } from '../../games/catalog.js';
import { GUIDE, guida } from '../../games/guide.js';
import { GAMES } from '../../games/index.js';
import { seatsAllowed } from '../../packages/engine/src/match.js';
import { optName, predefinite, classiche, riassuntoRegole, regoleCambiate, scelteTavolo, opzioniHTML, opzioniValide, regoleHTML } from '../../apps/hub/src/regole.js';
import { menuScreen, stagioneFeste, sceltaComputer } from '../../apps/hub/src/menu.js';
import { ricordo } from '../../apps/hub/src/store.js';

const DENARO = /monet|soldi|scommess|vincit|puntat|montepremi/i;
const conModo = (modo, fn) => { ricordo.set('tavolata.modo', modo); try { return fn(); } finally { ricordo.set('tavolata.modo', null); } };
const testi = (o) => JSON.stringify(o);
const parole = (t) => t.replace(/\*\*/g, '').split(/\s+/).filter(Boolean).length;

test('i Classici vengono prima del Natale, e Briscola è la prima', () => {
  const g = giocabili();
  const ultimoClassico = g.map((x) => x.categoria).lastIndexOf('classici');
  const primoNatale = g.findIndex((x) => x.categoria === 'natale');
  assert.equal(g[0].id, 'briscola');
  assert.ok(ultimoClassico < primoNatale, 'nessun gioco di Natale prima di un classico');
  assert.deepEqual(giochiDi('classici').map((x) => x.id), ['briscola', 'scopa', 'burraco', 'scala-40', 'tressette', 'scopone', 'rubamazzo']);
});

for (const oggi of ['2026-12-04T10:00:00', '2026-06-15T10:00:00', '2027-01-05T10:00:00']){
  test(`catalogo del modo al ${oggi.slice(0, 10)}: «Classici» è il primo scaffale, Briscola la prima carta`, () => {
    for (const modo of ['tv', 'telefoni', 'computer']){
      const { html } = menuScreen({ view: 'modo', modo }, { oggi: new Date(oggi) });
      const titoli = [...html.matchAll(/<h2[^>]*>([^<]+)</g)].map((m) => m[1].trim());
      const iCl = titoli.findIndex((t) => /^Classici/.test(t)), iNa = titoli.findIndex((t) => /Natale/.test(t));
      assert.ok(iCl >= 0 && iNa > iCl, `${modo}: ${titoli.join(' | ')}`);
      assert.ok(html.indexOf('data-game="') === html.indexOf('data-game="briscola"'), `${modo}: prima carta`);
      assert.ok(!DENARO.test(html));
      assert.equal(/È tempo di feste/.test(html), stagioneFeste(new Date(oggi)));
    }
  });
}

test('inizio (08 S1-S5, 09 §4): «Come giocate?» con la mano dei tre modi, «Gioca …», «Hai un codice?», niente catalogo', () => {
  const oggi = new Date('2026-12-04T10:00:00');
  const { html } = menuScreen({ view: 'inizio' }, { oggi });
  assert.match(html, /Come giocate\?/);
  assert.match(html, /class="mano-modi" role="radiogroup"/);
  const carte = [...html.matchAll(/class="carta-modo" role="radio" aria-checked="(true|false)"[^>]*data-modo="([a-z]+)"/g)].map((m) => [m[2], m[1]]);
  assert.deepEqual(carte, [['tv', 'true'], ['telefoni', 'false'], ['computer', 'false']], 'tre carte; senza modo ricordato è scelta la TV');
  assert.match(html, /class="bt gioca-modo" href="#\/modo\/tv"[^>]*>[\s\S]*?<span>Gioca con la TV<\/span>/);
  const pc = conModo('computer', () => menuScreen({ view: 'inizio' }, { oggi }).html);
  assert.match(pc, /aria-checked="true"[^>]*data-modo="computer"/, 'la mano parte dall\'ultimo modo scelto');
  assert.match(pc, /href="#\/modo\/computer"[^>]*>[\s\S]*?<span>Gioca da solo<\/span>/);
  assert.match(html, /Hai un codice\?/);
  assert.equal((html.match(/class="casella/g) || []).length, 5, 'cinque caselle');
  assert.match(html, /href="#\/come"/, '«?»: Come funziona, dove stanno le spiegazioni');
  assert.equal((html.match(/data-game=/g) || []).length, 0, 'il catalogo sta in #/modo/<modo>');
  assert.ok(html.indexOf('Come giocate?') < html.indexOf('Hai un codice?'));
  const come = menuScreen({ view: 'come' }).html;
  assert.match(come, /class="passi"/, 'scelta D9: tre passi');
  assert.equal((come.match(/class="passo"/g) || []).length, 3);
  assert.match(come, /AirPlay/, 'le domande dicono cosa fare con l’iPhone');
  assert.match(come, /denaro/, 'la domanda sul denaro resta');
});

test('inizio (voce 5): sotto i tre modi «Usa come tavolo», un pulsante discreto che apre il tavolo come TV', () => {
  const html = menuScreen({ view: 'inizio' }, { oggi: new Date('2026-12-06T10:00:00') }).html;
  // un pulsante (non un collegamento: apre un tavolo), testo sottolineato, raggiungibile con le frecce del telecomando
  // (main.js: button.btn); un verbo e due parole (scrittura-tavolata: pulsanti), l'icona della TV (icons.js: lo schermo
  // grande del tavolo); per il lettore di schermo il nome intero comincia con il testo che si vede
  assert.match(html, /<button type="button" class="btn testo schermo-tavolo" data-act="schermo-tavolo"><svg[^>]*data-ico="tv"[\s\S]*?<\/svg><span>Usa come tavolo<\/span><span class="solo-voce"> questo schermo<\/span><\/button>/);
  assert.equal((html.match(/data-act="schermo-tavolo"/g) || []).length, 1);
  assert.ok(html.indexOf('class="mano-modi"') < html.indexOf('data-act="schermo-tavolo"'), 'sotto i tre modi');
  assert.ok(html.indexOf('class="bt gioca-modo"') < html.indexOf('data-act="schermo-tavolo"'), 'dopo «Gioca …»: non prende il posto dell\'azione principale');
  assert.ok(html.indexOf('data-form="codice"') < html.indexOf('data-act="schermo-tavolo"'), 'dopo «Hai un codice?»');
});

test('inizio sul telefono: al massimo 15 parole (09 §2.5); «Usa come tavolo» solo da 600 px', () => {
  // menu.css: sotto i 600 px il pulsante dello schermo non si vede
  const css = readFileSync(new URL('../../apps/hub/src/menu.css', import.meta.url), 'utf8');
  assert.match(css, /@media \(max-width: 599\.98px\) \{\s*\.inizio-corpo \.schermo-tavolo \{ display: none; \}\s*\}/);
  for (const modo of [null, 'tv', 'telefoni', 'computer']){
    const html = conModo(modo, () => menuScreen({ view: 'inizio' }, { oggi: new Date('2026-12-06T10:00:00') }).html);
    const telefono = html.replace(/<button[^>]*schermo-tavolo[\s\S]*?<\/button>/, '')
      .replace(/<span class="solo-voce">[^<]*<\/span>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<p class="errore"[^>]*hidden><\/p>/g, '').replace(/<[^>]+>/g, ' ');
    const w = telefono.match(/\p{L}[\p{L}'’]*/gu) || [];
    assert.ok(w.length <= 15, `modo ${modo}: ${w.length} parole: ${w.join(' ')}`);
    assert.equal(w.includes('Gratis'), false, 'nessuna promessa «Gratis» sotto il marchio');
  }
});

test('catalogo contro il computer: solo i 9 giochi con il computer; con la TV e i telefoni il tocco apre il tavolo', () => {
  const pc = menuScreen({ view: 'modo', modo: 'computer' }, { oggi: new Date('2026-12-04T10:00:00') }).html;
  const ids = [...pc.matchAll(/data-game="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, 9);
  assert.ok(!ids.includes('tombola') && !ids.includes('mercante-in-rete'));
  assert.ok(!/data-apri=/.test(pc), 'contro il computer il tocco porta alla scheda');
  const tv = menuScreen({ view: 'modo', modo: 'tv' }, { oggi: new Date('2026-12-04T10:00:00') }).html;
  assert.equal((tv.match(/data-apri="/g) || []).length, 11);
});

test('la stagione delle feste va dal 1° dicembre al 6 gennaio', () => {
  assert.equal(stagioneFeste(new Date('2026-11-30T12:00:00')), false);
  assert.equal(stagioneFeste(new Date('2026-12-01T12:00:00')), true);
  assert.equal(stagioneFeste(new Date('2027-01-06T12:00:00')), true);
  assert.equal(stagioneFeste(new Date('2027-01-07T12:00:00')), false);
});

test('ogni gioco del catalogo ha i campi nuovi; chi si gioca ha un motore e la guida', () => {
  for (const g of CATALOG){
    for (const k of ['id', 'name', 'categoria', 'stato']) assert.ok(g[k] != null, `${g.id}.${k}`);
    if (g.stato !== 'gioca') continue;
    for (const k of ['famiglia', 'ordine', 'tagline', 'giocatori', 'difficolta', 'mazzo']) assert.ok(g[k] != null, `${g.id}.${k}`);
    assert.ok(GAMES[g.id], `motore di ${g.id}`);
    assert.ok(Array.isArray(g.durata) && g.durata.length === 2, `durata di ${g.id}`);
    assert.ok(durataTesto(g).length > 0);
    const gd = guida(g.id);
    assert.ok(gd, `guida di ${g.id}`);
    assert.equal(gd.passi.length, 3, `tre passi per ${g.id}`);
    for (const k of ['sezioni', 'parole', 'fonti']) assert.ok(gd[k] && gd[k].length, `${g.id}.${k}`);
    // forma delle regole (12-testi.md): una regola da ricordare, titoli di una-tre parole, una regola per punto
    assert.ok(gd.chiave && parole(gd.chiave) <= 22, `${g.id}: regola da ricordare breve`);
    for (const s of gd.sezioni){
      assert.ok(parole(s.titolo) <= 3, `${g.id}: titolo «${s.titolo}»`);
      assert.ok((s.punti?.length || 0) + (s.passi?.length || 0) > 0, `${g.id}: «${s.titolo}» vuota`);
      for (const t of [...(s.punti || []), ...(s.passi || [])]) if (!t.startsWith('Primiera:')) assert.ok(parole(t) <= 30, `${g.id}: punto lungo: ${t}`);
    }
    if (g.computer){
      assert.ok(GAMES[g.id].bot, `${g.id} ha il computer`);
      assert.ok(seatsAllowed(GAMES[g.id].rules, g.computer.posti), `${g.id}: ${g.computer.posti} posti ammessi`);
    }
  }
  assert.equal(giocabili().length, 11);
  assert.equal(Object.keys(GUIDE).length, 11);
  assert.equal(gameInfo('scopone').computer.posti, 4);
  assert.equal(gameInfo('cucu').computer.posti, 5);
});

test('niente parole di denaro nel catalogo e nelle guide', () => {
  assert.ok(!DENARO.test(testi(CATALOG)));
  assert.ok(!DENARO.test(testi(GUIDE)));
});

test('decisioni dell\'utente: Burraco con il semipulito, Scopone «10 a testa», Briscola al meglio di 3, «circa 20-30 minuti»', () => {
  assert.match(testi(guida('burraco')), /semipulito/);
  assert.match(testi(guida('scopone')), /10 a testa, tavola vuota \(scopone scientifico\)/);
  // al meglio di 3 (decisione del 06/12, G13): 2 o 3 smazzate da circa 10 minuti; prima, con una smazzata, «circa 10 minuti»
  assert.match(durataTesto(gameInfo('briscola'), true), /20-30 minuti/);
});

test('nomi delle opzioni: names come oggetto o elenco, poi valori di riserva', () => {
  assert.equal(optName({ values: [1, 2], names: { 1: 'uno', 2: 'due' } }, 2), 'due');
  assert.equal(optName({ values: [1, 2], names: ['uno', 'due'] }, 1), 'uno');
  assert.equal(optName({ values: [true, false] }, true), 'Sì');
  assert.equal(optName({ values: [11, 21] }, 21), '21');
});

test('regole di ogni gioco: predefinite = classiche, foglio con le sezioni, pillole valide', () => {
  for (const g of giocabili()){
    const rules = GAMES[g.id].rules;
    const def = predefinite(rules);
    assert.ok(classiche(rules, def), g.id);
    assert.equal(riassuntoRegole(rules, def), 'classiche', g.id);
    assert.deepEqual(opzioniValide(rules, def), def, g.id);
    const html = regoleHTML(g.id);
    for (const s of ['In breve', 'Da ricordare', 'Varianti', 'Parole', 'Fonti', ...guida(g.id).sezioni.map((x) => x.titolo)]) assert.ok(html.includes(`>${s}<`), `${g.id}: ${s}`);
    assert.equal((html.match(/data-salta="/g) || []).length, (html.match(/class="regole-sezione"/g) || []).length, `${g.id}: l'indice porta a ogni sezione`);
    const pill = opzioniHTML(rules, {}, { seats: g.computer?.posti || rules.players.min });
    if (Object.keys(rules.options || {}).length) assert.match(pill, /data-opt=/, g.id);
    const visibile = (html + pill).replace(/<[^>]*>/g, ' ');   // i nomi interni delle opzioni (chiave «monete») non si vedono
    assert.ok(!DENARO.test(visibile), `${g.id}: parole di denaro visibili`);
  }
});

test('scelte del tavolo che non sono regole (regola: false): il Cucù con «Ognuno gira la sua» resta con le regole classiche', () => {
  const rules = GAMES.cucu.rules, ognuno = rules.options.girata.values[1];
  assert.equal(rules.options.girata.regola, false);
  // contano solo le regole: la scelta del tavolo da sola non cambia niente
  assert.equal(classiche(rules, { girata: ognuno }), true);
  assert.equal(regoleCambiate(rules, { girata: ognuno }), 0);
  assert.equal(riassuntoRegole(rules, { girata: ognuno }), 'classiche');
  assert.equal(regoleCambiate(rules, { girata: ognuno, vite: 5 }), 1);
  assert.equal(riassuntoRegole(rules, { girata: ognuno, vite: 5 }), 'Vite a testa: 5 vite');
  // «Torna alle regole classiche» tiene le scelte del tavolo e toglie le regole
  assert.deepEqual(scelteTavolo(rules, { girata: ognuno, vite: 5, mazziereRe: true }), { girata: ognuno });
  assert.deepEqual(scelteTavolo(rules, { vite: 5 }), {});
  assert.deepEqual(scelteTavolo(GAMES.scopa.rules, predefinite(GAMES.scopa.rules)), {}, 'negli altri giochi sono tutte regole');
  const pill = opzioniHTML(rules, { girata: ognuno }, { seats: 4 });
  assert.match(pill, /data-opt="girata"/, 'la scelta c’è tra quelle di base');
  assert.ok(!/data-act="regole-classiche"/.test(pill), 'niente «Torna alle regole classiche»: le regole sono quelle');
  assert.match(opzioniHTML(rules, { girata: ognuno, vite: 5 }, { seats: 4 }), /data-act="regole-classiche"/);
  // il foglio delle regole al tavolo: classiche, e la scelta del tavolo a parte, dopo le regole
  const testo = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const foglio = testo(regoleHTML('cucu', { opzioni: { girata: ognuno } }));
  assert.match(foglio, /In questa partita si gioca con le regole classiche\./);
  assert.ok(!/Le regole di questa partita/.test(foglio));
  const iTavolo = foglio.indexOf('Scelte del tavolo, che non cambiano le regole:');
  assert.ok(iTavolo > foglio.indexOf('Vite a testa: 3 vite'), 'dopo le regole');
  assert.ok(foglio.indexOf('Le carte a fine mano: Ognuno gira la sua') > iTavolo, 'la scelta in uso, a parte');
  assert.match(testo(regoleHTML('cucu', { opzioni: { girata: ognuno, vite: 5 } })), /Le regole di questa partita:/);
  // la pagina delle regole fuori dal tavolo: anche lì a parte, con tutti e due i valori
  const pagina = testo(regoleHTML('cucu'));
  assert.ok(pagina.indexOf('Le carte a fine mano Si girano da sole di solito · Ognuno gira la sua') > pagina.indexOf('Scelte del tavolo, che non cambiano le regole:'));
  // contro il computer: «Regole classiche», non «1 regola cambiata»
  const html = menuScreen({ view: 'computer', id: 'cucu' }, { prep: { ...sceltaComputer('cucu'), opzioni: { girata: ognuno } } }).html;
  assert.match(html, /<span>Regole classiche<\/span>/);
  assert.ok(!/regola cambiata/.test(html));
});

test('contro il computer: la scelta di partenza ha i posti del catalogo e il livello normale', () => {
  const s = sceltaComputer('scopone');
  assert.equal(s.posti, 4);
  assert.equal(s.livello, 'normale');
  const { html } = menuScreen({ view: 'computer', id: 'cucu' }, { prep: sceltaComputer('cucu') });
  assert.match(html, /data-form="computer"/);
  assert.match(html, /data-act="livello"/);
  assert.equal(sceltaComputer('tombola'), null, 'senza computer non c\'è preparazione');
  assert.match(menuScreen({ view: 'computer', id: 'tombola' }).html, /Senza computer: da 2 persone/);
});

// la scheda (08 S8, S9, S16): un'azione sola che segue il modo; il nome si chiede una volta. Azione principale: un .bt
// pieno (oro o rosso); «Regole» è .bt.vetro, secondario
const azioni = (html) => (html.match(/class="bt( rosso| oro)?"/g) || []).length;
const pulsante = (act, testo) => new RegExp(`data-act="${act}"[^>]*>(?:<svg[\\s\\S]*?</svg>)?<span>${testo}</span>`);
test('scheda (08 S8): niente «Come giocate?», un solo pulsante principale secondo il modo', () => {
  for (const id of ['briscola', 'tombola', 'burraco']){
    const senza = menuScreen({ view: 'gioco', id }).html;
    assert.ok(!/Come giocate\?/.test(senza), `${id}: la scheda non chiede più il modo`);
    assert.ok(!/si impara|Facile:/.test(senza), `${id}: niente riga della difficoltà (R7)`);
    assert.match(senza, pulsante('scegli-modo', 'Gioca'), `${id}: senza modo «Gioca» apre il foglio dei modi`);
    assert.equal(azioni(senza), 1);
    for (const modo of ['tv', 'telefoni']){
      const html = conModo(modo, () => menuScreen({ view: 'gioco', id }).html);
      assert.match(html, pulsante('apri-tavolo', 'Apri il tavolo'), `${id} ${modo}: «Apri il tavolo»`);
      assert.match(html, /href="#\/modo\/(tv|telefoni)"/, `${id} ${modo}: si torna al catalogo del modo`);
      assert.equal(azioni(html), 1);
    }
  }
});
test('scheda in modo computer (08 S9): il riquadro dentro la scheda; senza computer si dice perché', () => {
  const html = conModo('computer', () => menuScreen({ view: 'gioco', id: 'scopa' }).html);
  assert.match(html, /data-form="computer"/);
  assert.match(html, /data-act="posti"/);
  assert.match(html, /<p class="regole-quali"><svg[^>]*data-ico="regole"[\s\S]*?<span>Regole classiche<\/span><\/p>/, 'le regole: l\'icona e le parole');
  assert.equal(azioni(html), 1, 'il solo pulsante pieno è «Inizia»');
  assert.match(html, /class="bt rosso" type="submit">[\s\S]*?<span>Inizia<\/span>/);
  const riquadro = (h) => h.slice(h.indexOf('<aside'), h.indexOf('</aside>'));
  assert.equal(riquadro(menuScreen({ view: 'computer', id: 'scopa' }).html), riquadro(html), 'la rotta /computer mostra lo stesso riquadro');
  const tombola = conModo('computer', () => menuScreen({ view: 'gioco', id: 'tombola' }).html);
  assert.match(tombola, /Senza computer: da 2 persone/);
  assert.match(tombola, /data-act="scegli-modo"/);
});
test('nome una volta (08 S9, S16): con il nome ricordato «Giochi come Sara · Cambia», senza campo', () => {
  const ls = new Map();
  globalThis.localStorage = { getItem: (k) => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) };
  try {
    const prep = sceltaComputer('briscola');
    assert.match(menuScreen({ view: 'computer', id: 'briscola' }, { prep }).html, /name="name"/, 'senza nome si chiede');
    ls.set('tavolata.nome', 'Sara');
    const html = menuScreen({ view: 'computer', id: 'briscola' }, { prep }).html;
    // la pedina e il nome con «tu»; «Giochi come» lo sente il lettore di schermo; «Cambia» dice che cosa cambia
    assert.match(html, /<p class="chi-sei"><span class="solo-voce">Giochi come<\/span><span class="persona io">[\s\S]*?<span class="persona-nome">Sara <span class="persona-tu">tu<\/span><\/span><\/span><button[^>]*data-act="nome-computer" aria-label="Cambia il tuo nome">Cambia</);
    assert.ok(!/name="name"/.test(html), 'con il nome ricordato niente campo');
    prep.nome = true;
    assert.match(menuScreen({ view: 'computer', id: 'briscola' }, { prep }).html, /name="name"[^>]*value="Sara"/, '«Cambia»: il campo con il nome di prima');
  } finally { delete globalThis.localStorage; }
});

test('informazioni come entità nel menu (14): regole cambiate, livello, «di solito», In arrivo', () => {
  const solo = (h) => h.replace(/<span class="solo-voce">[^<]*<\/span>/g, ' ');
  const prep = { ...sceltaComputer('briscola'), opzioni: { dueTolto: 'D' } };
  const html = menuScreen({ view: 'computer', id: 'briscola' }, { prep }).html;
  // quante regole sono cambiate, con la parola; quali, il lettore di schermo le legge (e «Cambia» le mostra)
  assert.match(html, /<p class="regole-quali"><svg[^>]*data-ico="regole"[\s\S]*?<span>1 regola cambiata<\/span><span class="solo-voce">: In tre: quale due si toglie\? Il due di denari<\/span><\/p>/);
  // la nota del livello non ripete il nome scritto sul chip
  assert.match(html, /<p class="nota">Gioca come una persona attenta\.<\/p>/);
  assert.ok(!/Normale: /.test(html));
  // la scelta di base: «di solito» come etichetta piccola, senza parentesi; il seme con la sua carta
  const pill = opzioniHTML(GAMES.briscola.rules, {}, { seats: 3 });
  assert.match(pill, /<span class="carta[^"]*carta-scelta[^"]*"[^>]*aria-hidden="true"[\s\S]*?<span>Il due di coppe<\/span><small class="di-solito">di solito<\/small><\/button>/);
  assert.ok(!/\(di solito\)/.test(pill + regoleHTML('briscola')), 'niente parentesi');
  // In arrivo: l'etichetta di stato nella pagina di un gioco che non c'è ancora, e tra i Classici
  assert.match(menuScreen({ view: 'gioco', id: 'ramino' }).html, /<aside class="modi-pannello"><p class="modo-nota"><span class="stato-etichetta tono-spento" data-stato="in-arrivo">/);
  const tutti = menuScreen({ view: 'giochi' }).html;
  assert.match(tutti, /<p class="nota presto-riga"><span class="stato-etichetta[^"]*" data-stato="in-arrivo">[\s\S]*?<\/span><span>Ramino<\/span><\/p>/);
  // i gruppi di In arrivo: un titolo e un elenco, ogni gioco con le persone (cifre per l'occhio, parole per la voce)
  assert.match(tutti, /<h3 class="presto-gruppo" id="presto-0">Carte<\/h3><ul class="presto-giochi" aria-labelledby="presto-0"><li class="presto-gioco"><b>Ramino<\/b><span class="dati-riga"><span class="dato"><svg[^>]*data-ico="persone"[\s\S]*?<span aria-hidden="true">2-6<\/span><span class="solo-voce">da 2 a 6 giocatori<\/span>/);
  assert.ok(!/<b>Carte:<\/b>/.test(tutti), 'niente «Carte: Ramino · Solitario»');
  assert.ok(!/ · /.test(solo(tutti.slice(tutti.indexOf('data-scaffale="presto"')))), 'In arrivo senza file di nomi separate da punti');
});

test('torna al tavolo (08 S3): in cima all\'Inizio, solo se il tavolo è ancora vivo', () => {
  const oggi = new Date('2026-12-04T10:00:00');
  try {
    ricordo.set('tavolata.tavoli', JSON.stringify([{ codice: 'ABCDE', gioco: 'briscola', quando: oggi.getTime() - 60000 }]));
    const html = menuScreen({ view: 'inizio' }, { oggi }).html;
    assert.match(html, /class="chip torna" href="#\/t\/ABCDE"[^>]*aria-label="Briscola ABCDE: torna al tavolo"[^>]*>[\s\S]*?<span>Briscola<\/span><b>ABCDE<\/b>/);
    assert.ok(html.indexOf('class="chip torna"') < html.indexOf('Come giocate?'), 'nella barra, prima dei modi');
    ricordo.set('tavolata.tavoli', JSON.stringify([{ codice: 'ABCDE', gioco: 'briscola', quando: oggi.getTime() - 7 * 3600e3 }]));
    assert.ok(!/class="chip torna"/.test(menuScreen({ view: 'inizio' }, { oggi }).html), 'un tavolo chiuso da ore non si propone');
  } finally { ricordo.set('tavolata.tavoli', null); }
});
