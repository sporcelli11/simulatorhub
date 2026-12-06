// «Niente muri» e «dire quello che è già vero» (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1, voce 10;
// schemi P35, P06, P04, P01). Tavolata è gratis, senza pubblicità e senza account, e il computer gioca con la sua sola
// vista: il prodotto lo dice, una volta, dove serve. Qui:
//   - nei testi che si leggono non compaiono le parole dei muri a pagamento dei concorrenti (Premium, VIP, Gold,
//     abbonamento, sblocca): nelle pagine disegnate e nei file che hanno testi visibili;
//   - le righe nuove ci sono: sotto il marchio, nell'invito, nella descrizione della pagina, in «Come funziona», nelle
//     regole dei giochi con il computer (una riga sola, scritta una volta in regole.js);
//   - quello che dicono è vero nel codice: il computer riceve solo la vista del suo posto e sceglie tra le mosse valide
//     di quel posto (services/table/src/table.js, tick); nessun tempo per il turno; nessuno toglie una persona dal tavolo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

globalThis.location ??= { host: 'tavolata.example', origin: 'https://tavolata.example', pathname: '/' };
globalThis.document ??= { documentElement: { dataset: {}, requestFullscreen(){} } };
const { CATALOG } = await import('../../games/catalog.js');
const { GAMES } = await import('../../games/index.js');
const { menuScreen, PROMESSA } = await import('../../apps/hub/src/menu.js');
const { regoleHTML, predefinite, RIGA_COMPUTER } = await import('../../apps/hub/src/regole.js');
const { invitaHTML, testoInvito } = await import('../../apps/hub/src/menu-tavolo.js');
const { tvSalottoHTML } = await import('../../apps/hub/src/tv-salotto.js');
const { ricordo } = await import('../../apps/hub/src/store.js');
const { createTable, handle, stateFor, tick, wakeAt } = await import('../../services/table/src/table.js');

const MURI = /\b(premium|vip|gold|abbonament[oi]|sblocc\w*)\b/i;
const ROOT = new URL('../../', import.meta.url);
const leggi = (p) => readFileSync(new URL(p, ROOT), 'utf8');
/** Quello che si legge: il testo senza i tag (testi per il lettore di schermo compresi) e i nomi in aria-label. */
const leggibile = (html) => `${html.replace(/<[^>]*>/g, ' ')} ${[...html.matchAll(/aria-label="([^"]*)"/g)].map((x) => x[1]).join(' ')}`.replace(/\s+/g, ' ');
/** Solo quello che si vede: senza i testi per il lettore di schermo, le icone e i tag. */
const vista = (html) => html.replace(/<span class="solo-voce">[^<]*<\/span>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const muro = (t) => t.match(new RegExp(`.{0,30}${MURI.source}.{0,20}`, 'i'))?.[0];

// ---------- niente muri ----------
test('niente muri nelle pagine: inizio, catalogo, schede, regole, «Come funziona», invito, TV in attesa', () => {
  const rotte = [{ view: 'inizio' }, ...['tv', 'telefoni', 'computer'].map((modo) => ({ view: 'modo', modo })),
    { view: 'giochi' }, { view: 'giochi', cat: 'classici' }, { view: 'giochi', cat: 'natale' },
    ...CATALOG.map((g) => ({ view: 'gioco', id: g.id })), ...Object.keys(GAMES).map((id) => ({ view: 'regole', id })),
    ...CATALOG.filter((g) => g.computer).map((g) => ({ view: 'computer', id: g.id })), { view: 'entra' }, { view: 'mazzo' }, { view: 'come' }];
  for (const r of rotte){
    const t = leggibile(menuScreen(r, { oggi: new Date('2026-12-06T10:00:00') }).html);
    assert.doesNotMatch(t, MURI, `${JSON.stringify(r)}: «${muro(t)}»`);
  }
  for (const id of Object.keys(GAMES)){
    const t = leggibile(regoleHTML(id, { pre: 'f', opzioni: predefinite(GAMES[id].rules) }));
    assert.doesNotMatch(t, MURI, `foglio delle regole di ${id}: «${muro(t)}»`);
  }
  const altri = { invito: invitaHTML('ABCDE') + testoInvito('ABCDE', 'https://tavolata.example/#/t/ABCDE', 'Briscola'),
    tv: tvSalottoHTML({ code: 'ABCDE' }, { table: { code: 'ABCDE', phase: 'salotto', game: null, members: [] }, me: null }) };
  for (const [dove, html] of Object.entries(altri)) assert.doesNotMatch(leggibile(html), MURI, `${dove}: «${muro(leggibile(html))}»`);
});

/** I file che hanno testi visibili (anche quelli delle schermate di partita, delle leghe e della TV in partita), senza
 *  i commenti: lì una parola può servire a spiegare il codice. */
const FILE_CON_TESTI = () => [
  'apps/hub/index.html',
  ...readdirSync(new URL('apps/hub/src/', ROOT)).filter((f) => f.endsWith('.js')).map((f) => `apps/hub/src/${f}`),
  'games/catalog.js', 'games/guide.js',
  ...readdirSync(new URL('games/', ROOT), { withFileTypes: true }).filter((d) => d.isDirectory())
    .flatMap((d) => ['ui.js', 'rules.js'].map((f) => `games/${d.name}/${f}`)).filter((p) => existsSync(new URL(p, ROOT))),
];
const senzaCommenti = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
test('niente muri nei file con i testi: hub, catalogo, guide, interfacce e regole dei giochi', () => {
  const files = FILE_CON_TESTI();
  assert.ok(files.length > 30, `file letti: ${files.length}`);
  for (const f of files){
    const t = senzaCommenti(leggi(f));
    assert.doesNotMatch(t, MURI, `${f}: «${muro(t)}»`);
  }
});

test('la prova dei muri li trova davvero', () => {
  for (const t of ['Passa a Premium', 'tavolo VIP', 'Gold', 'abbonamento mensile', 'Abbonamenti', 'Sblocca i giochi', 'sbloccare']) assert.match(t, MURI, t);
  for (const t of ['Gratis, senza pubblicità, senza account', 'Golden', 'vipera', 'blocca']) assert.doesNotMatch(t, MURI, t);
});

// ---------- le righe che dicono ciò che è vero ----------
test('inizio: sotto il marchio «Gratis, senza pubblicità, senza account», anche con «Torna al tavolo»', () => {
  assert.equal(PROMESSA, 'Gratis, senza pubblicità, senza account');
  const oggi = new Date('2026-12-06T10:00:00');
  const html = menuScreen({ view: 'inizio' }, { oggi }).html;
  const testa = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
  assert.match(testa, /<a class="marchio"[\s\S]*?<\/a>[\s\S]*<p class="inizio-promessa">Gratis, senza pubblicità, senza account<\/p>/, 'nella barra, dopo il marchio');
  assert.equal(vista(html).split(PROMESSA).length - 1, 1, 'una volta sola');
  try {
    ricordo.set('tavolata.tavoli', JSON.stringify([{ codice: 'ABCDE', gioco: 'briscola', quando: oggi.getTime() - 60000 }]));
    assert.match(menuScreen({ view: 'inizio' }, { oggi }).html, /<p class="inizio-promessa">Gratis, senza pubblicità, senza account<\/p>/, 'anche quando il nome del marchio lascia posto al tavolo');
  } finally { ricordo.set('tavolata.tavoli', null); }
});

test('la descrizione della pagina (meta description) dice gratis, senza pubblicità, senza account e niente da installare', () => {
  const d = leggi('apps/hub/index.html').match(/<meta name="description" content="([^"]*)">/)?.[1] || '';
  assert.match(d, /Gratis, senza pubblicità, senza account/);
  assert.match(d, /niente da installare/);
  assert.ok(d.length <= 170, `descrizione di ${d.length} caratteri: i motori di ricerca tagliano dopo circa 160`);
});

test('l\'invito dice che basta toccare il link e non c\'è niente da installare', () => {
  const url = 'https://tavolata.example/#/t/ABCDE';
  assert.equal(testoInvito('ABCDE', url, 'Briscola'), `Vieni a giocare a Briscola: tocca il link, niente da installare. ${url}`);
  assert.equal(testoInvito('ABCDE', url), `Vieni al tavolo ABCDE: tocca il link, niente da installare. ${url}`);
  assert.doesNotMatch(testoInvito('ABCDE', url, 'Briscola'), /soldi|scommess|vincit/i);
});

test('«Come funziona»: «Si paga qualcosa?» e il tempo per il turno, una domanda ciascuno', () => {
  const html = menuScreen({ view: 'come' }).html;
  const dom = Object.fromEntries([...html.matchAll(/<dt>([^<]*)<\/dt><dd>([^<]*)<\/dd>/g)].map((m) => [m[1], m[2]]));
  assert.equal(dom['Si paga qualcosa?'], 'No: è tutto gratis e non c’è pubblicità.');
  assert.equal(dom['C’è un tempo per il turno?'], 'No: pensi quanto vuoi e nessuno può toglierti dal tavolo.');
  assert.ok(dom['Si gioca con il denaro?'], 'la domanda sul denaro resta');
  for (const parola of ['gratis', 'pubblicità']) assert.equal((vista(html).match(new RegExp(parola, 'gi')) || []).length, 1, `«${parola}» una volta sola`);
});

test('regole: nei giochi con il computer una riga dice che vede solo le sue carte; nella pagina e nel foglio, una volta', () => {
  assert.equal(RIGA_COMPUTER, 'Il computer vede solo le sue carte e gioca le mosse che puoi fare tu.');
  for (const id of Object.keys(GAMES)){
    for (const html of [regoleHTML(id, { pre: 'pr' }), regoleHTML(id, { pre: 'f', opzioni: predefinite(GAMES[id].rules) })]){
      const n = vista(html).split(RIGA_COMPUTER).length - 1;
      if (GAMES[id].bot){
        assert.equal(n, 1, `${id}: una volta`);
        // nella sezione «In breve», con l'icona del computer accanto (icons.js: bot, un giocatore del computer)
        const breve = html.slice(html.indexOf('-breve"'), html.indexOf('</section>', html.indexOf('-breve"')));
        assert.match(breve, /<p class="regole-computer"><svg[^>]*data-ico="bot"[\s\S]*?<\/svg><span>Il computer vede solo le sue carte e gioca le mosse che puoi fare tu\.<\/span><\/p>/, id);
      } else assert.equal(n, 0, `${id}: senza computer la riga non c'è`);
    }
  }
});

// ---------- quello che dicono è vero nel codice ----------
const games = GAMES;
const chiave = (n) => `chiave-delle-prove-numero-${n}`.padEnd(24, 'x');
async function tavolo(nomi, gioco){
  const table = createTable('ABCDE', 1000);
  const atts = [];
  for (const [i, name] of nomi.entries()){ const att = { role: 'p' }; assert.ok((await handle(table, att, { t: 'ciao', name, key: chiave(i) }, { games, now: 1000 })).ok); atts.push(att); }
  assert.ok((await handle(table, atts[0], { t: 'gioco', game: gioco }, { games, now: 1000 })).ok);
  return { table, atts };
}

test('vero: il computer riceve solo la vista del suo posto e sceglie tra le mosse valide di quel posto (tick, table.js)', async () => {
  for (const id of Object.keys(GAMES).filter((k) => GAMES[k].bot)){
    const visti = [];
    const spia = { ...GAMES, [id]: { ...GAMES[id], bot: (view, legal, opts) => { visti.push({ view, legal }); return GAMES[id].bot(view, legal, opts); } } };
    const { table, atts } = await tavolo(['Anna'], id);
    const min = GAMES[id].rules.players.allowed ? Math.min(...GAMES[id].rules.players.allowed) : GAMES[id].rules.players.min;
    for (let i = 1; i < Math.max(2, min); i++) assert.ok((await handle(table, atts[0], { t: 'bot' }, { games, now: 1000 })).ok);
    assert.ok((await handle(table, atts[0], { t: 'via' }, { games, now: 1000 })).ok, id);
    let now = 1000;
    for (let k = 0; k < 400 && table.phase === 'partita' && visti.length < 6; k++){
      const s = stateFor(table, atts[0], { games });
      // Anna gioca come il computer (così non gira a vuoto tra «prepara» e «togli» della Scala 40)
      if (s.legal.length){ await handle(table, atts[0], { t: 'mossa', action: GAMES[id].bot(s.view, s.legal, { level: 'normale', rnd: Math.random }) }, { games, now }); continue; }
      if (table.botAt == null) break;
      now = table.botAt;
      const prima = structuredClone(table), n = visti.length;
      assert.ok(tick(table, { games: spia, now }), id);
      const v = visti[n];
      if (!v) continue;
      // la vista data al computer è quella che riceverebbe un telefono seduto al suo posto; le mosse sono quelle del posto
      const comeTelefono = (m) => stateFor(prima, { role: 'p', id: m.id }, { games });
      const suo = prima.members.find((m) => m.bot && prima.seats.includes(m.id) && JSON.stringify(comeTelefono(m).view) === JSON.stringify(v.view));
      assert.ok(suo, `${id}: il computer ha ricevuto una vista che non è quella del suo posto`);
      const sueMosse = comeTelefono(suo).legal.map((a) => JSON.stringify(a));
      for (const a of v.legal) assert.ok(sueMosse.includes(JSON.stringify(a)), `${id}: ${JSON.stringify(a)} non è una mossa valida del suo posto`);
    }
    assert.ok(visti.length > 0, `${id}: il computer ha giocato almeno una volta`);
  }
});

test('vero: nessun tempo per il turno (il tavolo non si sveglia per chi pensa) e nessuno toglie una persona dal tavolo', async () => {
  const { table, atts } = await tavolo(['Anna', 'Bruno'], 'briscola');
  assert.ok((await handle(table, atts[0], { t: 'via' }, { games, now: 1000 })).ok);
  const prima = JSON.stringify(table.match);
  assert.equal(wakeAt(table, 1000), null, 'nessuna sveglia sul turno di una persona');
  assert.equal(tick(table, { games, now: 1000 + 7 * 24 * 3600e3 }), false, 'dopo una settimana nessuno ha giocato al posto suo');
  assert.equal(JSON.stringify(table.match), prima);
  // il capotavola toglie solo i computer: con l'id di una persona non succede niente; «esci» toglie solo chi lo manda
  assert.equal((await handle(table, atts[0], { t: 'salotto' }, { games, now: 2000 })).ok, true);
  assert.equal((await handle(table, atts[0], { t: 'via-bot', id: atts[1].id }, { games, now: 2000 })).ok, false);
  assert.ok(table.members.some((m) => m.id === atts[1].id), 'Bruno resta al tavolo');
  assert.ok((await handle(table, atts[0], { t: 'esci' }, { games, now: 2000 })).ok);
  assert.ok(table.members.some((m) => m.id === atts[1].id) && !table.members.some((m) => m.id === atts[0].id), '«esci» toglie solo chi esce');
});
