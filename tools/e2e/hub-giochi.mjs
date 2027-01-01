// Prova nel browser di tutti i giochi accesi nel catalogo (L1): per ciascuno Anna tocca il gioco in «Scegli il gioco» e
// «Con gli amici»: il tavolo si apre. La TV apre la pagina del tavolo, gli altri entrano con il link, il capotavola
// siede i computer dal posto vuoto («Computer») e dà il via; poi i telefoni giocano a caso (carte con un tocco o due,
// pulsanti del gioco) per un certo numero di mosse. Per i giochi con il computer, poi, una partita da soli da
// #/gioco/<id>/computer (la rotta resta per i link: 08 §8.1) con «Esperto» ricordato dall'ultima volta: il tavolo ha i
// posti del catalogo e i computer «bravo», e dal «Via!» entro 5 s la partita è sul telefono (criterio A-3).
// Controlla: la partita parte su TV e telefoni, le mosse passano, nessun errore nella pagina.
// Uso: node tools/e2e/hub-giochi.mjs [id ...]   (senza id: tutti i giochi accesi). Schermate in tools/e2e/out/giochi-*.
// FILM=n: una schermata della TV ogni n mosse (film-<id>-NN.png); nel film niente abbandono né patta d'accordo, così la
// partita arriva in fondo. MOVES=n: quante mosse (24). POSTI=n: quanti posti. DURATA=ms: tetto per partita (8 minuti).
// FERMI=1: le persone non toccano niente e va avanti il tavolo (la Tombola, il Cavadduzzu).
// OUT=cartella: dove vanno le schermate. FILM_TEL=1: nel film anche il telefono di Anna.
// TV_VECCHIA=<chrome>: nel film anche la stessa TV in un browser del 2021, confrontata con questa (lib/tv-vecchia.mjs).
// LINGUA=en: i telefoni giocano in inglese (la TV li segue da sola) e alla fine si elenca l'italiano rimasto (lib/caccia.mjs).
// Telefoni in WebKit come un iPhone e TV in un Chromium vecchio: lib/motori.mjs (WEBKIT, TV_CHROMIUM, TV_SCHERMO).
import { createRequire } from 'node:module';
import { mkdirSync, appendFileSync } from 'node:fs';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { CATALOG, gameInfo } from '../../games/catalog.js';
import { GAMES } from '../../games/index.js';
import { avvia } from './lib/motori.mjs';
import { raccogli, testiDi, italiani } from './lib/caccia.mjs';
import { browserVecchio, confronta, pezzi } from './lib/tv-vecchia.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const { chromium, devices } = pw;
const { WebSocket } = await import('ws');   // il WebSocket di Node passerebbe dal proxy dell'ambiente
// OUT=cartella: le schermate vanno lì e non nel repository (più agenti che guardano giochi diversi insieme)
const OUT = process.env.OUT ? `${process.env.OUT.replace(/\/$/, '')}/` : new URL('./out/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
mkdirSync(OUT, { recursive: true });
const MOVES = Number(process.env.MOVES) || 24;
// azioni che non sono mosse: navigazione, trasmissione, menu «⋯», fogli del tavolo, uscita (contratto §9.1)
const NAV = new Set(['cast', 'ferma-tv', 'foglio-tv', 'tv-salotto', 'come-tv', 'pieno', 'specchio', 'salotto', 'ancora', 'gioco', 'bot', 'via-bot', 'via',
  'menu-tavolo', 'regole', 'esci', 'interrompi', 'condividi', 'conferma', 'conferma-si', 'regole-classiche', 'posti', 'livello',
  'cambia-gioco', 'cambia-nome', 'invita', 'foglio-computer', 'bot-livello', 'regolamento', 'dove', 'regole-tavolo', 'ho-capito', 'rivedi-aiuti', 'prese', 'continua',
  'reazioni', 'reazione']);   // G14: le reazioni aprono un foglio o mandano una frase, non sono mosse
const NAMES = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Franco', 'Giulia', 'Ivana', 'Luca', 'Marta', 'Nico', 'Olga'];

/** Quante persone e quanti computer: due persone se si può, poi computer fino a un numero di posti valido. */
function seatsFor(id){
  const { rules, bot } = GAMES[id];
  const allowed = rules.players.allowed || Array.from({ length: rules.players.max - rules.players.min + 1 }, (_, i) => rules.players.min + i);
  const n = allowed.find((k) => k >= 2) ?? allowed[0];
  const four = allowed.includes(4) && bot ? 4 : n; // dove c'è il computer si prova la tavola piena a quattro
  const voluti = Number(process.env.POSTI) || 0;    // POSTI=n: un altro numero di posti, se il gioco lo ammette
  const total = voluti && allowed.includes(voluti) && (bot || voluti <= NAMES.length) ? voluti : bot ? Math.max(four, 2) : Math.max(n, 2);
  const humans = bot ? 2 : total;
  return { humans, bots: total - humans };
}

/** Il codice del tavolo dall'indirizzo (#/t/CODICE): il telefono non lo scrive più nella testata (08 R4). */
const codiceDi = (p) => new URL(p.url()).hash.match(/^#\/t\/([A-Z]{5})$/)?.[1];
/** Chi siede al tavolo nel salotto: le righe dell'elenco (scelta D3) o le pedine dell'ovale delle coppie; i posti liberi
 *  «+» e chi sta ancora entrando non contano. */
const SEDUTI = '.salotto .membri > li:not(.vuota):not(.altri):not(.libero):not(.entrando)';
const seduti = (p) => p.locator(SEDUTI).count();
/** Siede un computer: «Computer» sul primo posto vuoto (studio «Dove e contro chi»). */
async function aggiungiComputer(p, livello){
  await p.locator(`.posto-riga.libero [data-act="bot"][data-val="${livello}"]:visible`).first().click();
}

// nel film di Nomi, cose, città si scrivono parole vere, sennò la TV mostrava solo «Nessuna parola»
const PAROLE = { B: ['Bianca Bruno Barbara Beatrice Bice', 'bussola borsa bicchiere botte bambola', 'Bari Bologna Bergamo Brindisi Biella', 'balena bue bruco beccaccia bisonte', 'banana barbabietola basilico bietola broccoli'],
  C: ['Carla Carlo Chiara Ciro Clara', 'chiave cuscino candela cappello corda', 'Como Catania Cagliari Cuneo Caserta', 'cane cervo coniglio cavallo cigno', 'carota cavolo ciliegia cipolla carciofo'],
  M: ['Marta Marco Maria Mario Mirko', 'martello mela matita maglia mazzo', 'Milano Matera Modena Mantova Messina', 'mucca mosca marmotta merlo mulo', 'mela melone mirtillo menta mandarino'],
  P: ['Paola Paolo Piero Pia Patrizia', 'pentola porta penna palla piatto', 'Palermo Pisa Parma Potenza Perugia', 'pecora picchio polpo panda pavone', 'pera pesca prugna patata pomodoro'],
  S: ['Sara Silvia Stefano Sandro Sofia', 'sedia scopa scala sapone sciarpa', 'Siena Salerno Sassari Savona Siracusa', 'scimmia serpente squalo struzzo salmone', 'susina sedano spinaci scarola salvia'],
  T: ['Teresa Tommaso Tina Tullio Tea', 'tavolo tappeto tazza telo timbro', 'Torino Trento Trieste Taranto Treviso', 'tigre topo talpa tartaruga tacchino', 'timo tartufo topinambur tamarindo trevisana'],
  F: ['Franco Franca Fabio Flavia Furio', 'forchetta fionda fiasco filo fazzoletto', 'Firenze Ferrara Foggia Forlì Fermo', 'foca formica falco faina fagiano', 'fragola fico finocchio fava fagiolo'],
  G: ['Giulia Gianni Gina Guido Greta', 'gomma guanto gonna gabbia giacca', 'Genova Gorizia Grosseto Gela Gallipoli', 'gatto gallo giraffa gufo ghiro', 'ginepro giuggiola gelso grano gombo'],
  L: ['Luca Laura Lucia Leo Livia', 'lampada libro lenzuolo lima letto', 'Lecce Lucca Livorno Latina Lodi', 'lupo leone lepre lince lontra', 'limone lattuga lampone lenticchia litchi'],
  R: ['Rosa Rita Renzo Remo Roberta', 'ruota righello rete rasoio racchetta', 'Roma Rimini Ravenna Ragusa Rieti', 'rana riccio rondine ragno ratto', 'rapa ribes ravanello rucola rosmarino'],
  A: ['Anna Aldo Ada Andrea Aurora', 'ago anello armadio ancora aquilone', 'Ancona Asti Arezzo Aosta Agrigento', 'asino ape anatra aquila alce', 'arancia albicocca aglio asparago ananas'],
  I: ['Ivana Ivo Ida Irene Igor', 'imbuto incudine inchiostro interruttore insegna', 'Imola Ischia Isernia Imperia Ivrea', 'iguana istrice ippopotamo iena ibis', 'indivia insalata ippocastano iceberg incenso'],
  N: ['Nina Nico Nadia Nino Nora', 'nastro nave nota nido nacchera', 'Napoli Novara Nuoro Nola Noto', 'narvalo nandu nibbio nutria nasello', 'nespola noce nocciola navone nettarina'],
  O: ['Olga Oscar Ornella Omar Oreste', 'ombrello orologio oblò orecchino oliera', 'Oristano Orvieto Otranto Ostia Orte', 'oca orso otaria orata ostrica', 'oliva ortica origano okra ocra'],
  V: ['Vito Vera Valeria Vanni Viola', 'vaso valigia vite ventaglio violino', 'Venezia Verona Vicenza Varese Viterbo', 'volpe vipera vespa vitello verme', 'verza vaniglia valeriana verbena visciola'] };
// le stesse, quando si gioca in inglese (LINGUA=en)
const WORDS = { B: ['Ben Bella Beth Barbara Brian', 'ball bag bottle basket brush', 'Boston Berlin Bristol Barcelona Bath', 'bear bee badger buffalo beetle', 'banana blueberry basil beetroot broccoli'],
  C: ['Clara Charlie Chloe Colin Claire', 'chair candle clock cup carpet', 'Cardiff Chicago Cairo Cork Chester', 'cat cow camel crab crow', 'carrot cabbage cherry celery coconut'],
  M: ['Mark Molly Martha Max Mia', 'mirror map mug magnet mask', 'Madrid Milan Manchester Munich Miami', 'mouse mole monkey moose moth', 'mango melon mushroom mint marrow'],
  P: ['Paul Polly Peter Penny Patrick', 'pen pillow plate phone pencil', 'Paris Porto Prague Perth Pisa', 'pig panda penguin parrot puma', 'pear plum potato pumpkin peach'],
  S: ['Sam Sarah Sophie Simon Stella', 'spoon scissors sofa soap shelf', 'Sydney Seville Stockholm Seoul Siena', 'snake seal shark swan squirrel', 'spinach strawberry sage squash swede'],
  T: ['Tom Tina Theo Tess Tony', 'table towel torch teapot tent', 'Turin Tokyo Toronto Tunis Tampa', 'tiger toad turtle turkey tuna', 'tomato turnip thyme tangerine tamarind'],
  F: ['Fiona Frank Fred Freya Felix', 'fork fan flag frame flute', 'Florence Frankfurt Fresno Faro Fargo', 'fox frog falcon ferret flamingo', 'fig fennel fava fern flax'],
  G: ['George Grace Gina Greg Gemma', 'glass glove guitar globe glue', 'Glasgow Geneva Genoa Granada Ghent', 'goat giraffe goose gorilla gecko', 'grape garlic ginger grapefruit gooseberry'],
  L: ['Lucy Leo Laura Liam Lily', 'lamp ladder lock lantern letter', 'London Lisbon Lyon Leeds Lima', 'lion lizard lobster lemur lynx', 'lemon lettuce leek lime lentil'],
  R: ['Rose Robert Ruth Ryan Rita', 'rope ruler ring radio rug', 'Rome Rio Reading Riga Rotterdam', 'rabbit rat raven rhino robin', 'radish raspberry rhubarb rosemary rocket'],
  A: ['Anna Adam Alice Andrew Amy', 'arrow anchor armchair album apron', 'Athens Amsterdam Ancona Austin Aberdeen', 'ant alligator antelope ape anteater', 'apple apricot avocado artichoke asparagus'],
  I: ['Ivy Ian Isla Isaac Iris', 'iron ink instrument icicle igloo', 'Istanbul Ipswich Innsbruck Inverness Izmir', 'iguana ibis impala ibex insect', 'iceberg ivy iris incense indigo'],
  N: ['Nora Nick Nina Neil Nathan', 'needle necklace napkin net notebook', 'Naples Nice Nairobi Norwich Newport', 'newt nightingale narwhal nuthatch numbat', 'nectarine nettle nut nutmeg nori'],
  O: ['Oliver Olive Oscar Olga Owen', 'oven oar orb organ ottoman', 'Oslo Oxford Oporto Ottawa Orlando', 'otter owl octopus ostrich orca', 'orange onion olive okra oregano'],
  V: ['Victor Vera Violet Vince Vicky', 'vase violin van valve vest', 'Venice Vienna Verona Valencia Vancouver', 'viper vulture vole vicuna vixen', 'vanilla violet vine verbena valerian'] };
async function scriviParole(p, i){
  const campi = p.locator('.nc-campo input[data-campo]:not([readonly])');
  for (let c = 0; c < await campi.count(); c++){
    const campo = campi.nth(c), lettera = (await campo.getAttribute('placeholder', { timeout: 800 }).catch(() => ''))?.[0];
    if (!(process.env.LINGUA === 'en' ? WORDS : PAROLE)[lettera] || await campo.inputValue().catch(() => 'x')) continue;
    if ((i + c) % 6 === 5) continue;   // a qualcuno una casella resta vuota, come dal vivo
    await campo.fill((process.env.LINGUA === 'en' ? WORDS : PAROLE)[lettera][c]?.split(' ')[i % 5] || '', { timeout: 1500 }).catch(() => {});
  }
}

const wanted = process.argv.slice(2);
const FILM = Number(process.env.FILM) || 0, FILM_ATTESA = Number(process.env.FILM_ATTESA) || 250;
// nel film la partita deve arrivare in fondo: niente abbandono né patta d'accordo (Dama, Scacchi), che i tocchi a caso
// trovavano presto
const NON_NEL_FILM = new Set(['abbandona', 'abbandona-si', 'offri-patta', 'accetta-patta', 'patta']);
// tetto di tempo per una partita: la TV che cambia da sola (i computer che giocano mentre le persone sono ferme) azzera
// l'attesa, quindi serve un limite che non dipende dai tocchi
const DURATA = Number(process.env.DURATA) || 8 * 60_000;
// i giochi da soli (catalogo: solo) hanno la loro prova: tools/e2e/hub-solitario.mjs
const ids = CATALOG.filter((g) => g.stato === 'gioca' && !g.solo && GAMES[g.id] && (!wanted.length || wanted.includes(g.id))).map((g) => g.id);
const srv = await startDevServer({ port: 0 });
const browser = await avvia(pw);
const vecchio = process.env.TV_VECCHIA ? await browserVecchio(process.env.TV_VECCHIA) : null;
let failed = 0;
const EN = process.env.LINGUA === 'en', CASA = EN ? '/en/' : '/', rimasti = new Map();
/** L'italiano rimasto nelle pagine in inglese: ogni testo una volta sola, con il gioco in cui si è visto. */
async function caccia(id, pagine){
  if (!EN) return;
  const visti = (await Promise.all(pagine.map(testiDi))).flat();
  if (!visti.length) throw new Error('la caccia all’italiano non ha raccolto nessun testo');
  // tutto ciò che si è letto a schermo, da rileggere con calma
  if (process.env.OUT) appendFileSync(`${OUT}testi-${id}.txt`, `${[...new Set(visti)].join('\n')}\n`);
  for (const [t, w] of italiani(visti, NAMES)) if (!rimasti.has(t)){ rimasti.set(t, id); console.log(`  it ${id}: ${t.slice(0, 220)}   [${w.slice(0, 4).join(' ')}]`); }
}

async function runGame(id){
  const errors = [];
  const ctxs = [];
  const page = async (opts, label) => {
    const ctx = await browser.newContext({ ...opts, ...(EN ? { locale: 'en-GB' } : {}) }); ctxs.push(ctx);
    if (EN) await raccogli(ctx);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
    return p;
  };
  try {
    const { humans, bots } = seatsFor(id);
    const players = [];
    const a = await page({ ...devices['Pixel 7'] }, 'Anna');
    await a.goto(`${srv.url}${CASA}#/gioca`);
    await a.click(`[data-apri="${id}"]`); await a.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
    await a.fill('input[name="name"]', 'Anna');
    await a.click('[data-form="nome"] button[type="submit"]');
    await a.waitForSelector('.salotto [data-act="via"]');   // c'è solo quando il gioco è scelto
    const code = codiceDi(a);
    if (!code) throw new Error(`rotta inattesa ${a.url()}`);
    players.push(a);
    const tv = await page({ viewport: { width: 1920, height: 1080 } }, 'TV');
    await tv.goto(`${srv.url}/#/tv/${code}`);
    if (EN) await tv.waitForURL('**/en/#/tv/*');
    const [largaV, altaV] = (process.env.TV_VECCHIA_SCHERMO || '1920x1080').split('x').map(Number);
    const vecchie = [];   // la TV del 2021 con questa versione e, con TV_VECCHIA_PRIMA, con quella di prima
    if (vecchio) for (const dist of ['', process.env.TV_VECCHIA_PRIMA].filter((d, i) => !i || d)){
      const v = await vecchio.apri(`${srv.url}/#/tv/${code}`, { width: largaV, height: altaV, dist });
      ctxs.push({ close: v.chiudi }); vecchie.push(v);
    }
    for (let i = 1; i < humans; i++){
      const p = await page({ ...devices[i % 2 ? 'iPhone 13' : 'Pixel 7'] }, NAMES[i]);
      await p.goto(`${srv.url}/#/t/${code}`);
      await p.fill('input[name="name"]', NAMES[i]);
      await p.click('[data-form="nome"] button[type="submit"]');
      await p.waitForSelector('.salotto');
      players.push(p);
    }
    for (let i = 0; i < bots; i++){
      const before = await seduti(a);
      await aggiungiComputer(a, 'normale');
      await a.waitForFunction(([sel, n]) => document.querySelectorAll(sel).length > n, [SEDUTI, before]);
      await a.keyboard.press('Escape').catch(() => {});
      await a.waitForFunction(() => !document.querySelector('dialog[open]'));
    }
    await a.waitForSelector('[data-act="via"]:not([disabled])');
    await a.click('[data-act="via"]');
    await a.waitForSelector('.tel', { timeout: 10000 });
    await tv.waitForSelector('.tv-tavolo', { timeout: 10000 });
    let moves = 0, idle = 0, tvPrima = '';
    // la Tombola e il Mercante vanno avanti da soli (rules.automatica): lì una mossa del tavolo vale come una mossa,
    // sennò la Tombola, dove nessuno tocca niente, risultava ferma. La conta la TV che cambia
    const daSolo = !!GAMES[id].rules.automatica;
    const scade = Date.now() + DURATA;
    /** Il tavolo della TV come testo e disegno: se cambia, la partita va avanti anche senza tocchi (i computer giocano,
     *  il tavolo fa passare il turno): l'Oca con le due persone nel pozzo e in prigione si fermava per caso. */
    const tvOra = () => tv.evaluate(() => (document.querySelector('.tv-tavolo')?.innerHTML || '') + (document.querySelector('.tv-momento')?.textContent || '')).catch(() => '');
    // FILM_TEL=1: con ogni fotogramma della TV anche il telefono di Anna (film-<gioco>-NN-tel.png): da qui si scelgono le
    // schermate vere della pagina del gioco e dell'Inizio (tools/e2e/foto-sito.mjs)
    const fotogramma = async (quale = String(moves / FILM).padStart(2, '0')) => {
      const nome = `${OUT}film-${id}-${quale}`;
      await tv.screenshot({ path: `${nome}.png` });
      const insieme = vecchio ? await Promise.all([tv.evaluate(pezzi), vecchie[0].valuta(pezzi), ...vecchie.map((v, i) => v.foto(`${nome}-2021${i ? '-prima' : ''}.png`))]) : null;
      if (insieme){
        const c = confronta(insieme[0], insieme[1] || [], largaV);
        console.log(`  ${nome.split('/').pop()}: ${c.pezzi} pezzi, scritte diverse ${c.diverse}/${c.scritte}, spostati ${c.spostati}${c.esempi.length ? `\n      ${c.esempi.slice(0, Number(process.env.ESEMPI) || 6).join('\n      ')}` : ''}`);
        if (process.env.CHIEDI) console.log('     ', await vecchie[0].valuta(process.env.CHIEDI));   // un'espressione, per capire un pezzo fuori posto
        if (vecchie[0].errori.length) errors.push(`TV del 2021: ${vecchie[0].errori[0]}`);
      }
      if (process.env.FILM_TEL) await a.screenshot({ path: `${nome}-tel.png` });
    };
    // le foto del sito: «Premi OK per sentire la voce» coprirebbe il nome del gioco (sulla TV vera lo toglie un tocco)
    if (FILM && process.env.FILM_TEL) await tv.addStyleTag({ content: '.voce-muta { display: none !important; }' });
    if (vecchio && FILM){
      for (const v of vecchie){ await v.aspetta('.tv-tavolo'); await v.ok(); }
      await tv.keyboard.press('Enter'); await tv.waitForTimeout(900); await fotogramma('avvio'); }
    while (moves < MOVES && idle < 120 && Date.now() < scade && !(await tv.locator('.tv-fine').count())){
      let did = false;
      for (const p of process.env.FERMI ? [] : players){
        if (FILM && id === 'nomi-cose-citta') await scriviParole(p, players.indexOf(p));
        const next = p.locator('[data-act="avanti"]');
        if (await next.count()){ await next.first().click().catch(() => {}); did = true; continue; }
        // le carte in mano; nei giochi da tavolo (Dama, Scacchi, Backgammon) si toccano le caselle del tavolo che hanno una mossa
        const cards = p.locator('.tel-mano [data-play]:not([aria-disabled="true"]):not([disabled]), .tel-tavolo button[data-play]:not([tabindex="-1"])');
        const buttons = [];
        for (const h of await p.locator('.tel [data-act]:not([disabled])').elementHandles()){
          const act = await h.getAttribute('data-act');
          if (!NAV.has(act) && !(FILM && NON_NEL_FILM.has(act)) && await h.isVisible()) buttons.push(h);   // un pulsante nascosto non si tocca
        }
        const nc = await cards.count();
        if (!nc && !buttons.length) continue;
        if (nc && (Math.random() < 0.7 || !buttons.length)){
          // un tocco; il secondo solo se la carta è rimasta «scelta» (doppio tocco)
          // la carta può sparire fra il conto e la lettura (il turno è passato): allora si riprova al giro dopo
          const play = await cards.nth(Math.floor(Math.random() * nc)).getAttribute('data-play', { timeout: 1500 }).catch(() => null);
          if (play == null) continue;
          // le carte in mano si coprono: si tocca il lato sinistro, che si vede sempre (al centro il tocco finiva sulla
          // carta accanto e la prova aspettava 30 secondi a carta)
          await p.locator(`[data-play="${play}"]`).first().click({ position: { x: 7, y: 24 }, timeout: 3000 }).catch(() => {});
          await p.waitForTimeout(60);
          const scelta = p.locator(`[data-play="${play}"].scelta`);
          const accesi = p.locator('.tel [data-drop].acceso');
          // la carta alzata con i punti d'arrivo già accesi (Burraco, Scala 40: scartare, calare, attaccare) si porta su
          // uno di quelli; il secondo tocco là la rimette giù e la partita restava ferma al primo scarto. Negli altri
          // giochi a volte si prova anche così, a volte con il doppio tocco
          const subito = (await scelta.count()) ? await accesi.count() : 0;
          if (subito && Math.random() < (FILM ? 0.85 : 0.5)) await accesi.nth(Math.floor(Math.random() * subito)).click().catch(() => {});
          else {
            if (await scelta.count()) await scelta.first().click({ position: { x: 7, y: 24 }, timeout: 3000 }).catch(() => {});
            // più mosse con la stessa carta (10 §4): la carta resta alzata e si tocca uno dei punti d'arrivo accesi
            await p.waitForTimeout(60);
            const na = (await scelta.count()) ? await accesi.count() : 0;
            if (na) await accesi.nth(Math.floor(Math.random() * na)).click().catch(() => {});
          }
        } else {
          const b = buttons[Math.floor(Math.random() * buttons.length)], due = await b.getAttribute('data-act').catch(() => '') === 'bussa';
          await b.click({ timeout: 3000 }).catch(() => {});
          if (due) await p.locator('[data-act="bussa"]').first().click({ timeout: 1000 }).catch(() => {});   // nel Trentuno si bussa con due colpi
        }
        moves++; did = true;
        // FILM=n: una schermata della TV ogni n mosse (film-<gioco>-NN.png), per guardare la regia nelle varie fasi
        if (FILM && moves % FILM === 0){ await tv.waitForTimeout(FILM_ATTESA); await fotogramma(); }
        if (moves === Math.floor(MOVES / 2)){
          await p.waitForTimeout(500);
          await p.screenshot({ path: `${OUT}giochi-${id}-telefono.png` });
          await tv.screenshot({ path: `${OUT}giochi-${id}-tv.png` });
        }
      }
      const ora = did ? '' : await tvOra();
      const cambiata = !did && ora !== tvPrima;
      idle = did || cambiata ? 0 : idle + 1;
      if (!did) tvPrima = ora;
      if (daSolo && cambiata){
        moves++;
        if (FILM && moves % FILM === 0){ await tv.waitForTimeout(FILM_ATTESA); await fotogramma(); }
        if (moves === Math.floor(MOVES / 2)){
          await a.screenshot({ path: `${OUT}giochi-${id}-telefono.png` });
          await tv.screenshot({ path: `${OUT}giochi-${id}-tv.png` });
        }
      }
      await a.waitForTimeout(did ? 100 : 200);
    }
    const ended = (await tv.locator('.tv-fine').count()) > 0;
    if (vecchio && FILM && ended){ await tv.waitForTimeout(4000); await fotogramma('fine'); }
    if (moves < Math.floor(MOVES / 2)){ // partita breve: la schermata si prende alla fine
      await a.waitForTimeout(500);
      await a.screenshot({ path: `${OUT}giochi-${id}-telefono.png` });
      await tv.screenshot({ path: `${OUT}giochi-${id}-tv.png` });
    }
    await caccia(id, [...players, tv]);
    if (!ended && moves < MOVES) throw new Error(`si è fermato dopo ${moves} mosse`);
    if (errors.length) throw new Error(`errori nella pagina: ${errors.slice(0, 3).join(' | ')}`);
    console.log(`· ${id}: ${humans} persone, ${bots} computer, ${moves} mosse${ended ? ', partita finita' : ''}`);
  } catch (e){
    failed++;
    console.error(`✗ ${id}: ${e.message}`);
  } finally {
    for (const c of ctxs) await c.close().catch(() => {});
  }
}

/** Lo stato del tavolo visto dalla TV (membri con il livello dei computer), con una connessione di sola lettura. */
function statoTavolo(code){
  return new Promise((done, fail) => {
    const ws = new WebSocket(`${srv.url.replace(/^http/, 'ws')}/api/tavoli/${code}/ws?role=tv`, { origin: srv.url });
    const t = setTimeout(() => { ws.close(); fail(new Error('nessuno stato dal tavolo')); }, 3000);
    ws.on('message', (data) => { let m; try { m = JSON.parse(String(data)); } catch { return; } if (m.t === 'stato'){ clearTimeout(t); ws.close(); done(m); } });
    ws.on('error', (e) => { clearTimeout(t); fail(new Error(`connessione al tavolo fallita: ${e.message}`)); });
  });
}

/** A-3: #/gioco/<id>/computer con «Esperto» ricordato → il tavolo con i posti del catalogo → «Via!»: entro 5 s la partita
 *  è sul telefono. */
async function runSolo(id){
  const g = gameInfo(id);
  if (!g?.computer) return;
  const ctx = await browser.newContext({ ...devices['Pixel 7'], ...(EN ? { locale: 'en-GB' } : {}) });
  if (EN) await raccogli(ctx);
  const errors = [];
  try {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(srv.url + CASA);
    await p.evaluate((id) => { localStorage.setItem(`desco.computer.${id}`, JSON.stringify({ livello: 'bravo' })); localStorage.setItem('desco.nome', 'Sara'); }, id);
    await p.goto(`${srv.url}${CASA}#/gioco/${id}/computer`);
    await p.waitForSelector('.salotto [data-act="via"]:not([disabled])');
    await p.waitForFunction((n) => document.querySelectorAll('.salotto .posto-riga:not(.libero), .salotto .pedina:not(.vuota):not(.altri)').length === n, g.computer.posti);
    const t0 = Date.now();
    await p.click('.salotto [data-act="via"]');
    await p.waitForSelector('.tel', { timeout: 5000 });
    const ms = Date.now() - t0;
    const code = new URL(p.url()).hash.match(/#\/t\/([A-Z]{5})/)?.[1];
    if (!code) throw new Error(`rotta inattesa ${p.url()}`);
    const st = await statoTavolo(code);
    const bots = st.table.members.filter((m) => m.bot);
    if (st.table.game !== id) throw new Error(`gioco ${st.table.game}`);
    if (st.table.members.length !== g.computer.posti) throw new Error(`${st.table.members.length} posti invece di ${g.computer.posti}`);
    if (!bots.length || bots.some((m) => m.bot !== 'bravo')) throw new Error(`computer: ${bots.map((m) => m.bot).join(', ')}`);
    if (st.table.phase !== 'partita' && st.table.phase !== 'fine') throw new Error(`fase ${st.table.phase}`);
    if (errors.length) throw new Error(`errori nella pagina: ${errors.slice(0, 3).join(' | ')}`);
    console.log(`· ${id} da soli: ${g.computer.posti} posti, computer «bravo», partita sul telefono in ${ms} ms`);
  } catch (e){
    failed++;
    console.error(`✗ ${id} da soli: ${e.message}`);
  } finally {
    await ctx.close().catch(() => {});
  }
}

try {
  for (const id of ids) await runGame(id);
  if (!vecchio) for (const id of ids) await runSolo(id);
} finally {
  await browser.close(); vecchio?.chiudi();
  await srv.close();
}
if (EN) console.log(`italiano rimasto: ${rimasti.size} testi`);
if (failed){ console.error(`${failed} giochi con problemi`); process.exit(1); }
console.log(`OK: ${ids.length} giochi provati nel browser`);
