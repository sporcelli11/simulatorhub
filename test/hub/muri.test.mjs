// «Niente muri» e «dire quello che è già vero» (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1, voce 10;
// schemi P35, P06, P04, P01). Il computer gioca con la sua sola vista: il prodotto lo dice, una volta, dove serve.
// ATTENZIONE (G19, 10/12/2026): la monetizzazione fa parte della visione. Questa prova NON è un divieto di vendere:
// controlla solo che oggi, con niente in vendita, non compaiano per sbaglio parole di cose che non esistono. Quando
// l'utente accende negozio, abbonamento o contenuti premium, l'elenco MURI qui sotto si aggiorna o si toglie. Qui:
//   - nei testi che si leggono non compaiono le parole dei muri a pagamento dei concorrenti (Premium, VIP, Gold,
//     abbonamento, sblocca): nelle pagine disegnate e nei file che hanno testi visibili;
//   - le righe nuove ci sono: sotto il marchio, nell'invito, nella descrizione della pagina, in «Come funziona», nelle
//     regole dei giochi con il computer (una riga sola, scritta una volta in regole.js);
//   - quello che dicono è vero nel codice: il computer riceve la stessa vista di un telefono al suo posto e sceglie tra
//     le mosse valide di quel posto (services/table/src/table.js, tick), con il minimo e il massimo dei posti e nella
//     Briscola in quattro fino alla fine (il compagno vede le carte del compagno); dopo 3 minuti fermi gioca il computer; nessuno
//     toglie una persona dal tavolo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

globalThis.location ??= { host: 'desco.example', origin: 'https://desco.example', pathname: '/' };
globalThis.document ??= { documentElement: { dataset: {}, requestFullscreen(){} } };
const { CATALOG } = await import('../../games/catalog.js');
const { GAMES } = await import('../../games/index.js');
const { menuScreen } = await import('../../apps/hub/src/menu.js');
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
  const altri = { invito: invitaHTML('ABCDE') + testoInvito('ABCDE', 'https://desco.example/#/t/ABCDE', 'Briscola'),
    tv: tvSalottoHTML({ code: 'ABCDE' }, { table: { code: 'ABCDE', phase: 'salotto', game: null, members: [] }, me: null }) };
  for (const [dove, html] of Object.entries(altri)) assert.doesNotMatch(leggibile(html), MURI, `${dove}: «${muro(leggibile(html))}»`);
});

/** I file che hanno testi visibili (anche quelli delle schermate nella partita, delle leghe e della TV in partita), senza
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
// la frase «Gratis, senza pubblicità, senza account» non è una decisione dell'utente (06/12/2026): l'Inizio non la mostra
test('inizio: nessuna promessa «gratis, senza pubblicità, senza account» sotto il marchio, nemmeno con «Torna al tavolo»', () => {
  const oggi = new Date('2026-12-06T10:00:00');
  const html = menuScreen({ view: 'inizio' }, { oggi }).html;
  assert.equal(html.includes('inizio-promessa'), false);
  assert.doesNotMatch(html, /senza pubblicità/i);
  try {
    ricordo.set('desco.tavoli', JSON.stringify([{ codice: 'ABCDE', gioco: 'briscola', quando: oggi.getTime() - 60000 }]));
    assert.equal(menuScreen({ view: 'inizio' }, { oggi }).html.includes('inizio-promessa'), false);
  } finally { ricordo.set('desco.tavoli', null); }
});

test('la descrizione della pagina (meta description) dice che si gioca dal browser e non promette «gratis, senza pubblicità, senza account»', () => {
  const d = leggi('apps/hub/index.html').match(/<meta name="description" content="([^"]*)">/)?.[1] || '';
  assert.doesNotMatch(d, /gratis|senza pubblicità|senza account/i);
  assert.match(d, /dal browser/i, 'si gioca dal browser, senza installare (studio «Dove e contro chi»)');
  assert.ok(d.length <= 170, `descrizione di ${d.length} caratteri: i motori di ricerca tagliano dopo circa 160`);
});

test('l\'invito dice chi aspetta, il gioco, il link e il codice per chi lo scrive a mano (studio «Dove e contro chi»)', () => {
  const url = 'https://desco.example/#/t/ABCDE';
  assert.equal(testoInvito('ABCDE', url, 'Briscola', 'Anna'), `Anna ti aspetta a Briscola. ${url} · codice ABCDE`);
  assert.equal(testoInvito('ABCDE', url), `Ti aspettano al tavolo. ${url} · codice ABCDE`);
  assert.doesNotMatch(testoInvito('ABCDE', url, 'Briscola'), /soldi|scommess|vincit/i);
});

test('condividere un invito manda il link una volta sola: è già nel testo, non si passa anche come url (07/12)', () => {
  for (const f of ['main.js', 'leghe.js']){
    const src = readFileSync(new URL(`../../apps/hub/src/${f}`, import.meta.url), 'utf8');
    const chiamate = [...src.matchAll(/navigator\.share\(\{([^}]*)\}\)/g)].map((m) => m[1]);
    assert.ok(chiamate.length >= 1, `${f}: la condivisione c'è`);
    for (const c of chiamate) assert.doesNotMatch(c, /\burl\b/, `${f}: navigator.share({${c}}) passa anche url, e il link esce due volte`);
  }
});

test('«Come funziona»: il tempo per il turno e il denaro; niente promesse «gratis», «senza pubblicità», «senza account» (non decise)', () => {
  const html = menuScreen({ view: 'come' }).html;
  // le domande sono righe che si aprono (redesign/17): la domanda in vista, la risposta al tocco
  const dom = Object.fromEntries([...html.matchAll(/<summary><span>([^<]*)<\/span><\/summary><div class="regole-corpo"><p>([^<]*)<\/p>/g)].map((m) => [m[1], m[2]]));
  assert.equal(dom['C’è un limite di tempo per ogni turno?'], 'No, prenditi il tempo che ti serve. Nei giochi con il computer, però, dopo 3 minuti senza una mossa il computer gioca una volta al posto tuo, così gli altri non restano fermi.');
  assert.ok(dom['Si gioca con denaro vero?'], 'la domanda sul denaro resta');
  assert.equal(dom['Si paga qualcosa?'], undefined, 'la domanda sul prezzo non c’è più');
  for (const parola of ['gratis', 'pubblicità', 'senza account', 'niente account']) assert.equal((vista(html).match(new RegExp(parola, 'gi')) || []).length, 0, `«${parola}» non compare`);
});

test('regole: nei giochi con il computer una riga dice che vede solo quello che vedresti tu al suo posto; nella pagina e nel foglio, una volta', () => {
  // non «solo le sue carte»: nella Briscola in quattro, finito il mazzo, il computer compagno vede le carte del compagno
  // (carteDelCompagno, Sì di solito), come una persona al suo posto; la prova della verità è più in basso
  assert.equal(RIGA_COMPUTER, 'Il computer vede solo quello che vedresti tu e fa solo le mosse che le regole permettono.');
  for (const id of Object.keys(GAMES)){
    for (const html of [regoleHTML(id, { pre: 'pr' }), regoleHTML(id, { pre: 'f', opzioni: predefinite(GAMES[id].rules) })]){
      const n = vista(html).split(RIGA_COMPUTER).length - 1;
      if (GAMES[id].bot){
        assert.equal(n, 1, `${id}: una volta`);
        // nella sezione «Come si gioca», sotto i passi, con l'icona del computer accanto (icons.js: bot, un giocatore del computer)
        const breve = html.slice(html.indexOf('-come"'), html.indexOf('</section>', html.indexOf('-come"')));
        assert.match(breve, /<p class="regole-computer"><svg[^>]*data-ico="bot"[\s\S]*?<\/svg><span>Il computer vede solo quello che vedresti tu e fa solo le mosse che le regole permettono\.<\/span><\/p>/, id);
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

/** Anna e posti-1 computer giocano a id; a ogni mossa del computer (tick) si controlla che la vista che riceve sia quella
 *  che riceverebbe un telefono seduto al suo posto e che scelga tra le mosse valide di quel posto. Restituisce le viste
 *  date al computer. tutta: fino alla fine della partita (altrimenti bastano le prime 6 mosse del computer). */
async function provaVistaDelComputer(id, posti, { tutta = false, giro = 0 } = {}){
  const visti = [];
  const spia = { ...GAMES, [id]: { ...GAMES[id], bot: (view, legal, opts) => { visti.push({ view, legal }); return GAMES[id].bot(view, legal, opts); } } };
  const { table, atts } = await tavolo(['Anna'], id);
  for (let i = 1; i < posti; i++) assert.ok((await handle(table, atts[0], { t: 'bot' }, { games, now: 1000 })).ok);
  assert.ok((await handle(table, atts[0], { t: 'via' }, { games, now: 1000 })).ok, `${id} in ${posti}`);
  assert.equal(table.seats.length, posti, `${id}: ${posti} posti`);
  let now = 1000;
  for (let k = 0; k < (tutta ? 3000 : 400) && table.phase === 'partita' && (tutta || visti.length < 6); k++){
    const s = stateFor(table, atts[0], { games });
    // Anna gioca come il computer (così non gira a vuoto tra «prepara» e «togli» della Scala 40)
    // nel Quiz Anna non chiude la domanda: aspetta la risposta del computer, come chi gioca davvero
    const sue = id === 'quiz' ? s.legal.filter((a) => a.type !== 'chiudi') : s.legal;
    if (sue.length){ await handle(table, atts[0], { t: 'mossa', action: GAMES[id].bot(s.view, sue, { level: 'normale', rnd: Math.random }) }, { games, now }); continue; }
    if (table.botAt == null) break;
    now = table.botAt;
    const prima = structuredClone(table), n = visti.length;
    assert.ok(tick(table, { games: spia, now }), id);
    const v = visti[n];
    if (!v) continue;
    // la vista data al computer è quella che riceverebbe un telefono seduto al suo posto; le mosse sono quelle del posto
    // (un collegamento non apre mai il posto di un computer: qui al suo posto c'è una persona, con lo stesso id)
    const comeTelefono = (m) => stateFor({ ...prima, members: prima.members.map((x) => (x.id === m.id ? { ...x, bot: null } : x)) }, { role: 'p', id: m.id }, { games });
    const suo = prima.members.find((m) => m.bot && prima.seats.includes(m.id) && JSON.stringify(comeTelefono(m).view) === JSON.stringify(v.view));
    assert.ok(suo, `${id} in ${posti}: il computer ha ricevuto una vista che non è quella del suo posto`);
    const sueMosse = comeTelefono(suo).legal.map((a) => JSON.stringify(a));
    for (const a of v.legal) assert.ok(sueMosse.includes(JSON.stringify(a)), `${id} in ${posti}: ${JSON.stringify(a)} non è una mossa valida del suo posto`);
  }
  // una partita può finire prima che il computer giochi (Asino in due: ad Anna resta una carta, pesca la gemella ed è
  // finita): è una partita valida, se ne prova un'altra
  if (!visti.length && table.phase !== 'partita' && giro < 5) return provaVistaDelComputer(id, posti, { tutta, giro: giro + 1 });
  assert.ok(visti.length > 0, `${id} in ${posti}: il computer ha giocato almeno una volta`);
  if (tutta) assert.notEqual(table.phase, 'partita', `${id} in ${posti}: la partita è arrivata alla fine`);
  return visti;
}
/** I numeri di posti da provare: il minimo e il massimo del gioco (al massimo 8, quanti ne disegna il tavolo comune). */
const postiDa = (rules) => {
  const p = rules.players.allowed || [rules.players.min, rules.players.max];
  return [...new Set([Math.max(2, Math.min(...p)), Math.min(8, Math.max(...p))])];
};

test('vero: il computer riceve solo la vista del suo posto e sceglie tra le mosse valide di quel posto (tick, table.js), con il minimo e il massimo dei posti', async () => {
  // la Tombola no: il computer tiene le cartelle e non ha mai una mossa (il banco è una persona, games/tombola/bot.js)
  for (const id of Object.keys(GAMES).filter((k) => GAMES[k].bot && k !== 'tombola')){
    for (const posti of postiDa(GAMES[id].rules)) await provaVistaDelComputer(id, posti);
  }
});

test('vero anche nella Briscola in quattro: finito il mazzo il computer compagno vede le carte del compagno, come chi siede al suo posto', async () => {
  // carteDelCompagno è Sì di solito (games/briscola/rules.js): la riga delle regole non può dire «solo le sue carte»
  assert.equal(GAMES.briscola.rules.options.carteDelCompagno.default, true);
  const visti = await provaVistaDelComputer('briscola', 4, { tutta: true });
  const conCompagno = visti.filter((v) => v.view.partnerHand);
  assert.ok(conCompagno.length > 0, 'il caso succede davvero: almeno una vista con le carte del compagno');
  assert.ok(conCompagno.every((v) => v.view.stockCount === 0), 'solo a mazzo finito');
  assert.doesNotMatch(RIGA_COMPUTER, /sue carte/);
  // la pagina delle regole della Briscola dice tutte e due le cose, e non si contraddicono
  const pagina = vista(regoleHTML('briscola', { pre: 'pr' }));
  assert.ok(pagina.includes(RIGA_COMPUTER));
  assert.match(pagina, /compagn/);
});

test('vero: dopo 3 minuti senza mossa gioca il computer, una mossa sola (Sergio, 20/12), e nessuno toglie una persona dal tavolo', async () => {
  const { table, atts } = await tavolo(['Anna', 'Bruno'], 'briscola');
  assert.ok((await handle(table, atts[0], { t: 'via' }, { games, now: 1000 })).ok);
  const prima = JSON.stringify(table.match);
  assert.equal(wakeAt(table, 1000), 1000 + 3 * 60e3, 'la sveglia del turno di una persona suona dopo 3 minuti');
  assert.equal(tick(table, { games, now: 1000 + 3 * 60e3 - 1 }), false, 'prima dei 3 minuti nessuno gioca al posto suo');
  assert.equal(JSON.stringify(table.match), prima);
  assert.equal(tick(table, { games, now: 1000 + 3 * 60e3 }), true, 'dopo 3 minuti il computer fa la mossa');
  assert.equal(table.scaduto?.lunga, true);
  assert.equal(table.members.filter((m) => !m.bot).length, 2, 'la persona resta al suo posto');
  // il capotavola toglie solo i computer: con l'id di una persona non succede niente; «esci» toglie solo chi lo manda
  assert.equal((await handle(table, atts[0], { t: 'salotto' }, { games, now: 2000 })).ok, true);
  assert.equal((await handle(table, atts[0], { t: 'via-bot', id: atts[1].id }, { games, now: 2000 })).ok, false);
  assert.ok(table.members.some((m) => m.id === atts[1].id), 'Bruno resta al tavolo');
  assert.ok((await handle(table, atts[0], { t: 'esci' }, { games, now: 2000 })).ok);
  assert.ok(table.members.some((m) => m.id === atts[1].id) && !table.members.some((m) => m.id === atts[0].id), '«esci» toglie solo chi esce');
});
