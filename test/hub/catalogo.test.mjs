// Prove del catalogo, delle regole scritte e della pagina d'inizio (PL-A): nelle feste il Natale viene prima, nel resto
// dell'anno i Classici (richiesta di Sergio del 22/12/2026), ogni gioco ha i campi e la guida, niente parole di denaro, le scelte delle regole leggono
// label, names, help, advanced e when con valori di riserva.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATALOG, giocabili, giochiDi, gameInfo, durataTesto } from '../../games/catalog.js';
import { GUIDE, guida } from '../../games/guide.js';
import { GAMES } from '../../games/index.js';
import { haProva } from '../../games/prove.js';
import { seatsAllowed } from '../../packages/engine/src/match.js';
import { optName, predefinite, classiche, riassuntoRegole, regoleCambiate, scelteTavolo, opzioniHTML, opzioniValide, regoleHTML } from '../../apps/hub/src/regole.js';
import { menuScreen, stagioneFeste, livelloComputer, MOTTO, iTuoiGiochi, FILTRI, passaFiltro, PAGINE_ANNUNCI } from '../../apps/hub/src/menu.js';
import { ricordo } from '../../apps/hub/src/store.js';
import { INFORMATIVA } from '../../apps/hub/src/conto.js';

const DENARO = /monet|soldi|scommess|vincit|puntat|montepremi/i;
const testi = (o) => JSON.stringify(o);
const parole = (t) => t.replace(/\*\*/g, '').split(/\s+/).filter(Boolean).length;

test('nel catalogo di base i Classici vengono prima del Natale, e Briscola è la prima', () => {
  const g = giocabili();
  const ultimoClassico = g.map((x) => x.categoria).lastIndexOf('classici');
  const primoNatale = g.findIndex((x) => x.categoria === 'natale');
  assert.equal(g[0].id, 'briscola');
  assert.ok(ultimoClassico < primoNatale, 'nessun gioco di Natale prima di un classico');
  assert.deepEqual(giochiDi('classici').map((x) => x.id), ['briscola', 'scopa', 'burraco', 'scala-40', 'tressette', 'scopone', 'rubamazzo', 'ramino', 'briscola-chiamata', 'solitario', 'cirulla', 'scopa-15', 'traversone']);
});

for (const oggi of ['2026-12-04T10:00:00', '2026-06-15T10:00:00', '2027-01-05T10:00:00']){
  test(`«Scegli il gioco» al ${oggi.slice(0, 10)}: nelle feste il Natale è il primo scaffale, nel resto dell'anno i Classici`, () => {
    const { html } = menuScreen({ view: 'gioca' }, { oggi: new Date(oggi) });
    const feste = stagioneFeste(new Date(oggi));
    assert.deepEqual([...html.matchAll(/data-scaffale="([^"]+)"/g)].map((m) => m[1]), feste ? ['natale', 'classici', 'tavolo'] : ['classici', 'natale', 'tavolo']);
    assert.equal(html.match(/data-game="([^"]+)"/)[1], feste ? 'tombola' : 'briscola', 'prima carta');
    assert.ok(!DENARO.test(html));
    assert.equal(/È tempo di feste/.test(html), feste);
  });
}

test('inizio nelle feste (22/12): che cos\'è Desco nella testata, i primi giochi di Natale, come si gioca, gli altri, perché Desco', () => {
  const { html } = menuScreen({ view: 'inizio' }, { oggi: new Date('2026-12-22T10:00:00') });
  assert.match(html, /<h1 class="eroe-titolo">La TV diventa il tavolo da gioco<\/h1><p class="eroe-frase">Il telefono è il tuo controller\./);
  assert.match(html, /<p class="eroe-genere">Giochi di Natale, di carte e da tavolo<\/p>/);
  assert.equal(MOTTO, 'Il tuo tavolo da gioco.', 'il motto dell\'utente (09/12)');
  assert.ok(html.includes(MOTTO));
  assert.equal((html.match(/<h1/g) || []).length, 1);
  assert.equal((html.match(/class="bt gioca-home"/g) || []).length, 1, 'una sola azione principale');
  assert.match(html, /class="bt gioca-home" href="#natale" data-salta="natale">[\s\S]*?<span>Gioca ora<\/span>/, 'scende alla lista dei giochi di Natale (Sergio, 22/12)');
  assert.match(html, /href="#altri-natale" data-salta="altri-natale"><span>Altri 7 giochi di Natale<\/span>/);
  assert.match(html, /class="btn secondario collega-home" href="#\/sulla-tv"/, 'la TV di casa è a un tocco');
  assert.match(html, /class="btn secondario ho-codice" href="#\/entra"/, 'chi è invitato entra con il codice');
  const posto = (x) => { const i = html.indexOf(x); assert.ok(i >= 0, x); return i; };
  const ordine = ['class="eroe eroe-racconto eroe-feste"', 'id="natale"', 'class="come-inizio"', 'id="altri-natale"', 'class="perche"', 'data-fila="classici"', 'data-fila="tavolo"', 'class="modi-giocare"', 'class="invito-leghe" href="#/leghe"', 'class="piede-inizio"'].map(posto);
  assert.deepEqual(ordine, [...ordine].sort((a, b) => a - b), 'l\'ordine della pagina');
  const locandine = [...html.matchAll(/<section class="vetrina"[\s\S]*?<\/section>/g)].map((m) => m[0]).join('');
  assert.deepEqual([...locandine.matchAll(/data-game="([^"]+)"/g)].map((m) => m[1]), giochiDi('natale').filter((g) => g.stato === 'gioca').map((g) => g.id), 'tutti i giochi di Natale, una volta sola');
  assert.equal((locandine.match(/class="locandina /g) || []).length, 11, 'ognuno con la sua scena');
  assert.ok(!DENARO.test(html));
});

test('inizio fuori dalle feste: la stessa testata senza Natale, i Classici prima e il Natale in fondo', () => {
  const { html } = menuScreen({ view: 'inizio' }, { oggi: new Date('2027-02-10T10:00:00') });
  assert.match(html, /<h1 class="eroe-titolo">La TV diventa il tavolo da gioco<\/h1>/);
  assert.match(html, /class="bt gioca-home" href="#\/gioca"[^>]*>[\s\S]*?<span>Inizia a giocare<\/span>/);
  assert.ok(html.indexOf('data-fila="classici"') < html.indexOf('id="natale"') && !html.includes('eroe-feste'));
});

test('chi torna trova subito i suoi giochi: fuori dalle feste il pulsante è il suo più giocato, la spiegazione scende', () => {
  assert.deepEqual(iTuoiGiochi({ tombola: 4, scopa: 9, cucu: 4 }).map((g) => g.id), ['scopa', 'tombola', 'cucu'], 'solo quelli giocati davvero, dal più giocato');
  assert.deepEqual(iTuoiGiochi({}), [], 'alla prima visita niente fila finta');
  try {
    ricordo.set('desco.cammino', JSON.stringify({ giochi: { cucu: 3, briscola: 1 }, vinteGiochi: {} }));
    const { html } = menuScreen({ view: 'inizio' }, { oggi: new Date('2026-12-22T10:00:00') });
    assert.match(html, /class="bt gioca-home" href="#natale" data-salta="natale">/, 'nelle feste il pulsante è uguale per tutti');
    assert.match(menuScreen({ view: 'inizio' }, { oggi: new Date('2027-02-10T10:00:00') }).html, /class="bt gioca-home" href="\/cucu" data-game="cucu"[\s\S]*?<span>Gioca a Cucù<\/span>/);
    assert.match(html, /data-fila="tuoi"[\s\S]*?I tuoi giochi/);
    assert.ok(html.indexOf('data-fila="tavolo"') < html.indexOf('class="come-inizio"'));
  } finally { ricordo.set('desco.cammino', null); }
});

test('la guida (#/come): i capitoli, le altre domande e un pulsante per cominciare', () => {
  const come = menuScreen({ view: 'come' }).html;
  assert.match(come, /<h1 class="barra-titolo">Guida<\/h1>/);
  assert.match(come, /AirPlay/, 'le domande dicono cosa fare con l’iPhone');
  assert.match(come, /denaro/, 'la domanda sul denaro resta');
  assert.match(come, /href="#\/gioca"[^>]*>[\s\S]*?<span>Inizia a giocare<\/span>/);
});

test('i filtri del catalogo: ognuno trova almeno due giochi e la prima schermata segna quello scelto', () => {
  const g = giocabili().map((x) => { const n = x.giocatori.match(/\d+/g)?.map(Number) || [1]; return { cat: x.categoria, min: Math.min(...n), max: Math.max(...n), fine: x.durata[1], solo: !!(x.computer || x.solo) }; });
  for (const [f] of FILTRI) assert.ok(g.filter((x) => passaFiltro(f, x)).length >= 2, f);
  assert.match(menuScreen({ view: 'gioca', f: 'soli' }).html, /data-f="soli" aria-pressed="true"/);
  assert.match(menuScreen({ view: 'gioca', f: 'natale' }).html, /<h1 class="barra-titolo">Giochi di Natale<\/h1>/);
});

test('inizio (voce 5): in fondo «Usa questo schermo come TV», un pulsante discreto che apre il tavolo come TV', () => {
  const html = menuScreen({ view: 'inizio' }, { oggi: new Date('2026-12-06T10:00:00') }).html;
  // un pulsante (non un collegamento: apre un tavolo), testo sottolineato, raggiungibile con le frecce del telecomando
  // (main.js: button.btn); un verbo e due parole (scrittura-desco: pulsanti), l'icona della TV (icons.js: lo schermo
  // grande del tavolo); «tavolo» resta il tavolo da gioco: lo schermo fa da TV (studio «Dove e contro chi»)
  assert.match(html, /<button type="button" class="btn testo schermo-tavolo" data-act="schermo-tavolo"><svg[^>]*data-ico="tv"[\s\S]*?<\/svg><span>Usa questo schermo come TV<\/span><\/button>/);
  assert.equal((html.match(/data-act="schermo-tavolo"/g) || []).length, 1);
  assert.ok(html.indexOf('class="bt gioca-home"') < html.indexOf('data-act="schermo-tavolo"'), 'dopo «Gioca»: non prende il posto dell\'azione principale');
});

test('inizio sul telefono: sopra i giochi al massimo 42 parole (erano 28 prima che la testata dicesse che cos\'è Desco); «Usa questo schermo come TV» solo da 600 px', () => {
  // menu.css: sotto i 600 px il pulsante dello schermo non si vede
  const css = readFileSync(new URL('../../apps/hub/src/menu.css', import.meta.url), 'utf8');
  assert.match(css, /@media \(max-width: 599\.98px\) \{\s*\.inizio-corpo \.schermo-tavolo \{ display: none; \}\s*\}/);
  const html = menuScreen({ view: 'inizio' }, { oggi: new Date('2026-12-06T10:00:00') }).html;
  const telefono = html.slice(0, html.indexOf('<section class="vetrina"')).replace(/<button[^>]*schermo-tavolo[\s\S]*?<\/button>/, '')
    .replace(/<span class="solo-voce">[^<]*<\/span>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<div class="scena-benvenuto"[\s\S]*?<\/div>/, ' ').replace(/<b class="profilo-livello"[^>]*>[^<]*<\/b>/, ' ').replace(/<p class="errore"[^>]*hidden><\/p>/g, '').replace(/<[^>]+>/g, ' ');
  const w = telefono.match(/\p{L}[\p{L}'’]*/gu) || [];
  assert.ok(w.length <= 42, `${w.length} parole: ${w.join(' ')}`);
  assert.equal(w.includes('Gratis'), false, 'nessuna promessa «Gratis» sotto il marchio');
});

test('«Scegli il gioco»: tutti i 29 giochi pronti, nessuno sparisce; il tocco apre il foglio «Come giocate a …?» (data-apri)', () => {
  const html = menuScreen({ view: 'gioca' }, { oggi: new Date('2026-12-04T10:00:00') }).html;
  const ids = [...html.matchAll(/data-game="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, 29);
  assert.ok(ids.includes('tombola') && ids.includes('mercante-in-rete'));
  assert.equal((html.match(/data-apri="/g) || []).length, 29);
  assert.ok(!/chip-modo/.test(html), 'niente chip del modo');
  assert.match(html, /<h1 class="barra-titolo">Scegli il gioco<\/h1>/);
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
  assert.equal(giocabili().length, 29);
  assert.equal(Object.keys(GUIDE).length, 29);
  assert.equal(gameInfo('scopone').computer.posti, 4);
  assert.equal(gameInfo('cucu').computer.posti, 5);
});

test('niente parole di denaro nel catalogo e nelle guide', () => {
  assert.ok(!DENARO.test(testi(CATALOG)));
  assert.ok(!DENARO.test(testi(GUIDE)));
});

test('decisioni dell\'utente: Burraco con il semipulito, Scopone «10 a testa», Briscola al meglio di 3, «circa 20-30 minuti»', () => {
  assert.match(testi(guida('burraco')), /semipulito/);
  assert.match(testi(guida('scopone')), /10 carte e la tavola resta vuota \(scopone scientifico\)/);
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
    for (const s of ['Da ricordare', 'Come si gioca', 'Tutte le regole', 'Passo per passo', 'Varianti', 'Parole del gioco', 'Fonti', ...guida(g.id).sezioni.map((x) => x.titolo)]) assert.ok(html.includes(`>${s}<`), `${g.id}: ${s}`);
    // l'ordine è fisso, dal più importante: in una riga, da ricordare, come si gioca, i punti, tutte le regole, varianti, fonti
    const ordine = ['-riga"', '-ricorda"', '-come"', ...(guida(g.id).punti ? ['-punti"'] : []), '-tutte"', '-varianti"', '-parole"', '-fonti"'].map((k) => html.indexOf(`id="r${k}`));
    assert.ok(ordine.every((x, i) => x >= 0 && (i === 0 || x > ordine[i - 1])), `${g.id}: ordine delle sezioni ${ordine}`);
    // il testo completo sta nelle sezioni che si aprono, chiuse all'inizio: una per sezione della guida
    assert.equal((html.match(/<details class="regole-apri regole-sezione"/g) || []).length, guida(g.id).sezioni.length, `${g.id}: una sezione che si apre per ogni sezione`);
    assert.ok(!/<details[^>]* open/.test(html), `${g.id}: le sezioni sono chiuse all'inizio`);
    // in vista restano poche parole: fuori dalle sezioni che si aprono meno di 240, titoli e pulsanti compresi (prima da 400 a 650)
    const inVista = html.replace(/<div class="variante-corpo">[\s\S]*?<\/div><\/details>/g, ' ').replace(/<div class="regole-corpo">[\s\S]*?<\/div><\/details>/g, ' ').replace(/<span class="solo-voce">[^<]*<\/span>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<span class="carta-indice">[^<]*<\/span>/g, ' ').replace(/<[^>]+>/g, ' ');
    assert.ok(parole(inVista) < 240, `${g.id}: ${parole(inVista)} parole in vista`);
    // «Fai un giro di prova» è nel foglio dove il gioco ha il suo giro; al tavolo si apre in un'altra scheda
    assert.equal(/href="#\/prova\//.test(html), haProva(g.id), `${g.id}: giro di prova`);
    assert.equal(/href="#\/prova\/[^"]+" target="_blank"/.test(regoleHTML(g.id, { pre: 'f', opzioni: def, prova: 'nuova' })), haProva(g.id), g.id);
    assert.ok(!/#\/prova\//.test(regoleHTML(g.id, { prova: false })), `${g.id}: sulla TV niente giro di prova`);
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
  assert.match(foglio, /In questa partita si usano le regole classiche\./);
  assert.ok(!/Le regole di questa partita/.test(foglio));
  const iTavolo = foglio.indexOf('Le scelte del tavolo non cambiano le regole:');
  assert.ok(iTavolo > foglio.indexOf('Vite a testa: 3 vite'), 'dopo le regole');
  assert.ok(foglio.indexOf('Le carte a fine mano: Ognuno gira la sua') > iTavolo, 'la scelta in uso, a parte');
  assert.match(testo(regoleHTML('cucu', { opzioni: { girata: ognuno, vite: 5 } })), /Le regole di questa partita:/);
  // la pagina delle regole fuori dal tavolo: anche lì a parte, con tutti e due i valori
  const pagina = testo(regoleHTML('cucu'));
  assert.ok(pagina.indexOf('Le carte a fine mano: Si girano da sole regola più comune') > pagina.indexOf('Le scelte del tavolo non cambiano le regole:'));
  assert.match(pagina, /Si girano da sole regola più comune · Ognuno gira la sua/, 'al tocco, tutti e due i valori');
});

test('contro il computer: il livello dell\'ultima volta per ogni gioco, «normale» la prima volta', () => {
  const ls = new Map();
  globalThis.localStorage = { getItem: (k) => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) };
  try {
    assert.equal(livelloComputer('scopone'), 'normale');
    ls.set('desco.computer.scopone', JSON.stringify({ livello: 'bravo', posti: 4 }));
    assert.equal(livelloComputer('scopone'), 'bravo', 'anche dai ricordi di prima (con i posti)');
    ls.set('desco.computer.scopone', JSON.stringify({ livello: 'fortissimo' }));
    assert.equal(livelloComputer('scopone'), 'normale');
  } finally { delete globalThis.localStorage; }
  assert.ok(gameInfo('tombola').computer, 'la Tombola ha il computer (07/12)');
  assert.equal(gameInfo('mercante-in-rete').computer, false);
});

// la scheda (08 S8, S9, S16): un'azione sola che segue il modo; il nome si chiede una volta. Azione principale: un .bt
// pieno (oro o rosso); «Regole» è .bt.vetro, secondario
const azioni = (html) => (html.match(/class="bt( rosso| oro)?"/g) || []).length;
const pulsante = (act, testo) => new RegExp(`data-act="${act}"[^>]*>(?:<svg[\\s\\S]*?</svg>)?<span>${testo}</span>`);
test('scheda (08 S8): niente «Come giocate?» scritto, un solo pulsante principale «Gioca» che apre il foglio dei modi', () => {
  for (const id of ['briscola', 'tombola', 'burraco']){
    const html = menuScreen({ view: 'gioco', id }).html;
    assert.ok(!/Come giocate\?/.test(html), `${id}: la domanda sta nel foglio`);
    assert.ok(!/si impara|Facile:/.test(html), `${id}: niente riga della difficoltà (R7)`);
    assert.match(html, pulsante('scegli-modo', 'Gioca'), `${id}: «Gioca» apre il foglio dei modi`);
    assert.match(html, /href="#\/gioca"/, `${id}: si torna a «Scegli il gioco»`);
    assert.equal(azioni(html), 1);
  }
});
test('informazioni come entità nel menu (14): «regola più comune», In arrivo', () => {
  const solo = (h) => h.replace(/<span class="solo-voce">[^<]*<\/span>/g, ' ');
  // la scelta di base: «di solito» come etichetta piccola, senza parentesi; il seme con la sua carta
  const pill = opzioniHTML(GAMES.briscola.rules, {}, { seats: 3 });
  assert.match(pill, /<span class="carta[^"]*carta-scelta[^"]*"[^>]*aria-hidden="true"[\s\S]*?<span>Il due di coppe<\/span><small class="di-solito">regola più comune<\/small><\/button>/);
  assert.ok(!/\(regola più comune\)/.test(pill + regoleHTML('briscola')), 'niente parentesi');
  // In arrivo: il Ramino è arrivato il 14/12/2026 e ora si gioca; senza giochi in arrivo non c'è lo scaffale né la riga
  // «in arrivo» tra i Classici (la forma dei gruppi resta in menu.js, presto(), per i prossimi)
  assert.match(menuScreen({ view: 'gioco', id: 'ramino' }).html, /data-act="scegli-modo" data-id="ramino"/);
  const tutti = menuScreen({ view: 'gioca' }).html;
  assert.ok(!/data-stato="in-arrivo"/.test(tutti) && !/data-scaffale="presto"/.test(tutti), 'nessun gioco in arrivo: niente scaffale');
  assert.ok(!/ · /.test(solo(tutti)), 'niente file di nomi separate da punti');
});

test('torna al tavolo (08 S3): in cima all\'Inizio, solo se il tavolo è ancora vivo', () => {
  const oggi = new Date('2026-12-04T10:00:00');
  try {
    ricordo.set('desco.tavoli', JSON.stringify([{ codice: 'ABCDE', gioco: 'briscola', quando: oggi.getTime() - 60000 }]));
    const html = menuScreen({ view: 'inizio' }, { oggi }).html;
    assert.match(html, /class="chip torna" href="#\/t\/ABCDE"[^>]*aria-label="Briscola ABCDE: torna al tavolo"[^>]*>[\s\S]*?<span>Briscola<\/span><b>ABCDE<\/b>/);
    assert.ok(html.indexOf('class="chip torna"') < html.indexOf('eroe-titolo'), 'nella barra, prima del benvenuto');
    ricordo.set('desco.tavoli', JSON.stringify([{ codice: 'ABCDE', gioco: 'briscola', quando: oggi.getTime() - 7 * 3600e3 }]));
    assert.ok(!/class="chip torna"/.test(menuScreen({ view: 'inizio' }, { oggi }).html), 'un tavolo chiuso da ore non si propone');
  } finally { ricordo.set('desco.tavoli', null); }
});

test('la pagina a cui porta un annuncio (Cucù): niente giochi che ricordano l\'azzardo negli «Altri giochi», in fondo privacy e contatti', () => {
  const RICORDANO = ['tombola', 'sette-e-mezzo', 'mercante-in-rete', 'cavadduzzu', 'trentuno', 'oca', 'backgammon', 'diecimila'];
  for (const [id, scelti] of Object.entries(PAGINE_ANNUNCI)){
    const { html } = menuScreen({ view: 'gioco', id });
    const altri = html.slice(html.indexOf('id="altri-t"'), html.indexOf('piede-scheda'));
    assert.deepEqual([...altri.matchAll(/data-game="([^"]+)"/g)].map((m) => m[1]), [...scelti]);
    for (const x of scelti){ assert.equal(gameInfo(x).stato, 'gioca'); assert.ok(!RICORDANO.includes(x) && x !== id, x); }
    const piede = html.slice(html.indexOf('piede-scheda'));
    for (const u of [INFORMATIVA.completa, INFORMATIVA.cookie, `mailto:${INFORMATIVA.indirizzo}`]) assert.ok(piede.includes(`href="${u}"`), u);
    assert.match(piede, /href="#\/testi\/termini" data-nav>Termini</);
  }
  assert.ok(!menuScreen({ view: 'gioco', id: 'briscola' }).html.includes('piede-scheda'), 'le altre pagine restano com\'erano');
});
