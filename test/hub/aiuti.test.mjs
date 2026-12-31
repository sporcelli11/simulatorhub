// «Rivedi i suggerimenti» (Come funziona) azzera i ricordi che gli aiuti leggono davvero
// (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §5.2): prima azzerava desco.guida.*, che nessuno scrive.
// Oggi gli aiuti con un ricordo sono la mano disegnata (gesti.js, desco.aiuto.trascina) e l'avviso dei posti compatti
// (posti.js, desco.aiuto.posti: «Tocca un nome per vedere i conti di tutti.», una volta sola).
// Che la mano torni nella stessa pagina, senza ricaricare, lo prova tools/e2e/hub-tavolo.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { AIUTI, rivediAiuti, ricordo } from '../../apps/hub/src/store.js';
import { AIUTO } from '../../apps/hub/src/gesti.js';

const SRC = new URL('../../apps/hub/src/', import.meta.url);
const GAMES = new URL('../../games/', import.meta.url);
const sorgenti = [
  ...readdirSync(SRC).filter((f) => f.endsWith('.js')).map((f) => [f, readFileSync(new URL(f, SRC), 'utf8')]),
  ...readdirSync(GAMES, { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap((d) => {
    try { return [[`${d.name}/ui.js`, readFileSync(new URL(`${d.name}/ui.js`, GAMES), 'utf8')]]; } catch { return []; }
  }),
];
const aiuto = (k) => AIUTI.some((p) => k.startsWith(p));
// i ricordi che non sono aiuti: «Rivedi i suggerimenti» non li tocca
// (desco.silenzioso: «Silenzioso» nel menu «⋯», niente vibrazione quando tocca a te; store.js, turno.js)
const NON_AIUTI = ['desco.chiave', 'desco.nome', 'desco.seduto.', 'desco.mazzo', 'desco.indici', 'desco.conferma',
  'desco.silenzioso', 'desco.accesso', 'desco.modo', 'desco.contro.', 'desco.tavoli', 'desco.computer.', 'desco.leghe', 'desco.tv.',
  'desco.sigillo', 'desco.animale', 'desco.colore', 'desco.cammino', 'desco.reazioni', 'desco.ospite-unito.', 'desco.casa',   // desco.casa: il tavolo di casa, contro il computer senza rete (net.js)
  'desco.prova',   // questo dispositivo non conta nelle statistiche: lo scrive la console (presenza.js, presto.js)
  'desco.posti',   // desco.posti: i conti degli altri in vista o con un tocco (posti compatti, G22; posti.js)
  'desco.lingua',   // la lingua scelta con «English» o «Italiano» (lingua.js, presto.js)
  'desco.dopo-accesso', 'desco.oauth',   // G26 (conto.js): il tavolo da aprire dopo l'entrata, il giro da Google o Apple
  'desco.consenso',   // G28 (consenso.js): «Accetta» o «Rifiuta» nel riquadro «Cookie e statistiche»
  'desco.catalogo',   // i cambi del catalogo dalla console, uguali per tutti (catalogo-vivo.js)
  'desco.annuncio',
  'desco.opinione',   // quando il telefono ha chiesto «Com'è andata?» l'ultima volta (opinione.js): una volta ogni tre giorni
   // l'annuncio della console nella pagina d'inizio, uguale per tutti (annuncio.js)
  'desco.audio', 'desco.passo.', 'desco.voce',   // la voce narrante: volumi, livelli e secondi del capotavola, e da questo schermo (voce-tavolo.js)
  'desco.aperto.',   // come questa scheda è arrivata a un tavolo aperto a tutti (aperti.js)
  'desco.smorfia'];   // la Smorfia di casa scritta l'ultima volta, da rimettere al tavolo (games/tombola/ui.js)
// scritti e letti da nessuno: main.js li scrive alla fine della prima partita, per gli aiuti della prima partita che
// oggi non ci sono (01-voce-degli-utenti.md P15). Non sono aiuti, quindi il pulsante non li tocca; se un aiuto torna a
// leggerli, la prova qui sotto fallisce e la chiave va spostata sotto desco.aiuto.
const SOLO_SCRITTI = ['desco.intro', 'desco.giocato.'];

/** La chiave (o il suo prefisso, fino a ${) che un argomento nomina: una stringa o una costante del file. */
function chiaveDi(arg, costanti){
  const a = arg.trim();
  const m = /^(['`])(desco\.[^'`$]*)/.exec(a);
  return m ? m[2] : (costanti.get(a) ?? null);
}
/** La posizione `a` della riga sta dentro la chiamata che apre la parentesi in `da`? */
function dentro(riga, da, a){
  let d = 0;
  for (let i = da; i < a; i++){ if (riga[i] === '(') d++; else if (riga[i] === ')' && --d === 0) return false; }
  return d > 0;
}
/** Come un file usa i ricordi: ricordo.set scrive; ricordo.get, conta e json leggono. Una lettura della stessa chiave
 *  dentro ricordo.set (ricordo.set(k, ricordo.get(k) + 1), un contatore) non accende niente: si segna a parte. */
function usi(testo){
  const costanti = new Map([...testo.matchAll(/const\s+([A-Z_]+)\s*=\s*['`](desco\.[^'`$]*)['`]/g)].map((m) => [m[1], m[2]]));
  const out = [];
  for (const riga of testo.split('\n')){
    const scritte = [...riga.matchAll(/ricordo\.set(\()([^,)]*)/gd)].map((m) => ({ arg: m[2].trim(), da: m.indices[1][0] }));
    for (const { arg } of scritte){ const k = chiaveDi(arg, costanti); if (k) out.push({ k, uso: 'scrive' }); }
    for (const m of riga.matchAll(/ricordo\.(?:get|conta|json)\(([^,)]*)/g)){
      const k = chiaveDi(m[1], costanti);
      const contatore = scritte.some((s) => s.arg === m[1].trim() && dentro(riga, s.da, m.index));
      if (k) out.push({ k, uso: contatore ? 'contatore' : 'legge' });
    }
  }
  return out;
}
const tutti = sorgenti.flatMap(([f, t]) => usi(t).map((u) => ({ ...u, f })));

/** Un localStorage finto: le chiavi sono proprietà proprie (store.js le elenca con Object.keys). */
function finto(){
  const s = {};
  Object.defineProperties(s, {
    getItem: { value: (k) => (Object.hasOwn(s, k) ? s[k] : null) },
    setItem: { value: (k, v) => { s[k] = String(v); } },
    removeItem: { value: (k) => { delete s[k]; } },
  });
  return s;
}

test('il pulsante azzera la mano disegnata; i ricordi della prima partita e desco.guida no', () => {
  assert.equal(AIUTO, 'desco.aiuto.trascina');
  assert.ok(aiuto(AIUTO), 'la mano disegnata (gesti.js)');
  for (const k of ['desco.intro', 'desco.giocato.briscola']) assert.ok(!aiuto(k), `${k}: nessun aiuto lo legge`);
  assert.ok(!AIUTI.some((p) => p.startsWith('desco.guida')), 'desco.guida.* non lo scrive nessuno');
});

test('«Silenzioso» è una scelta da tenere: la sua chiave sta in NON_AIUTI e non sotto un prefisso degli aiuti', () => {
  const store = readFileSync(new URL('store.js', SRC), 'utf8');
  const chiavi = [...store.matchAll(/ricordo\.(?:get|set)\('(desco\.silenzioso)'/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(chiavi)], ['desco.silenzioso'], 'store.js la legge e la scrive');
  assert.ok(NON_AIUTI.includes('desco.silenzioso'));
  assert.ok(!aiuto('desco.silenzioso'), '«Rivedi i suggerimenti» non la tocca');
  assert.match(store, /desco\.silenzioso \('1'/, 'è nell\'elenco delle chiavi in testa a store.js');
});

test('il lettore delle prove trova scritture, letture e contatori', () => {
  const u = usi("export const A = 'desco.aiuto.x';\nif (ricordo.get(A)) ricordo.set(A, '1');\n"
    + "ricordo.set(`desco.n.${id}`, Number(ricordo.get(`desco.n.${id}`)) + 1);\nricordo.json('desco.t', []);");
  assert.deepEqual(u, [{ k: 'desco.aiuto.x', uso: 'scrive' }, { k: 'desco.aiuto.x', uso: 'legge' },
    { k: 'desco.n.', uso: 'scrive' }, { k: 'desco.n.', uso: 'contatore' }, { k: 'desco.t', uso: 'legge' }]);
});

test('ogni prefisso azzerato è letto da un aiuto, e ogni ricordo scritto sotto quel prefisso ha chi lo legge', () => {
  for (const p of AIUTI){
    const chi = tutti.filter((u) => u.uso === 'legge' && u.k.startsWith(p) && u.f !== 'store.js');
    assert.ok(chi.length, `${p}: nessun aiuto lo legge (scriverlo e azzerarlo non riaccende niente)`);
  }
  for (const s of tutti.filter((u) => u.uso === 'scrive' && aiuto(u.k))){
    assert.ok(tutti.some((u) => u.uso === 'legge' && u.k === s.k), `${s.k} (${s.f}): scritto ma nessun aiuto lo legge`);
  }
  assert.ok(tutti.some((u) => u.f === 'gesti.js' && u.uso === 'legge' && u.k === AIUTO), 'la mano disegnata legge il suo ricordo');
});

test('i ricordi della prima partita restano solo scritti: se un aiuto li legge, vanno sotto desco.aiuto.', () => {
  for (const p of SOLO_SCRITTI){
    const u = tutti.filter((x) => x.k.startsWith(p));
    assert.ok(u.some((x) => x.uso === 'scrive'), `${p}: nessuno lo scrive più, toglilo da SOLO_SCRITTI`);
    assert.deepEqual(u.filter((x) => x.uso === 'legge').map((x) => x.f), [], `${p}: ora qualcosa lo legge`);
    // anche fuori da ricordo (localStorage.getItem, una costante): ogni riga che lo nomina è una scrittura
    const re = new RegExp(`['\`]${p.replace(/\./g, '\\.')}`);
    for (const [f, t] of sorgenti){
      for (const riga of t.split('\n').filter((r) => re.test(r))){
        assert.match(riga, new RegExp(`ricordo\\.set\\(${re.source}`), `${f}: ${riga.trim()}`);
      }
    }
  }
});

test('ogni ricordo desco.* del codice è un aiuto, una scelta da tenere o un ricordo solo scritto', () => {
  const chiavi = new Set();
  for (const [f, t] of sorgenti){
    if (f === 'store.js') continue;
    for (const m of t.matchAll(/['`](desco\.[a-z]+\.?)/g)) chiavi.add(m[1]);
  }
  assert.ok(chiavi.size >= 10, [...chiavi].join(', '));
  const di = (elenco, k) => elenco.some((p) => k.startsWith(p) || p.startsWith(k));
  for (const k of chiavi){
    const posti = [aiuto(k), di(NON_AIUTI, k), di(SOLO_SCRITTI, k)].filter(Boolean).length;
    assert.equal(posti, 1, `${k}: aiuto, scelta da tenere o solo scritto?`);
  }
});

test('«Rivedi i suggerimenti» toglie gli aiuti visti e lascia nome, posto, mazzo, tavoli, leghe, scelte e prima partita', () => {
  const prima = globalThis.localStorage;
  globalThis.localStorage = finto();
  try {
    const aiutiVisti = [AIUTO, 'desco.aiuto.altro'];
    const resta = { 'desco.chiave': 'k1', 'desco.nome': 'Anna', 'desco.seduto.ABCDE': '1', 'desco.mazzo': 'napoletane',
      'desco.indici': 'si', 'desco.conferma': 'due', 'desco.silenzioso': '1', 'desco.modo': 'tv', 'desco.tavoli': '[]',
      'desco.computer.briscola': '{}', 'desco.leghe': '[]', 'desco.intro': '1', 'desco.giocato.briscola': '2' };
    for (const k of aiutiVisti) ricordo.set(k, '1');
    for (const [k, v] of Object.entries(resta)) ricordo.set(k, v);
    rivediAiuti();
    for (const k of aiutiVisti) assert.equal(ricordo.get(k), null, `${k} azzerato`);
    for (const [k, v] of Object.entries(resta)) assert.equal(ricordo.get(k), v, `${k} resta`);
    for (const k of Object.keys(resta)) ricordo.set(k, null);
  } finally { globalThis.localStorage = prima; }
  // senza localStorage (navigazione privata) i ricordi stanno in memoria: si azzerano lo stesso
  ricordo.set(AIUTO, '1'); ricordo.set('desco.nome', 'Bruno');
  rivediAiuti();
  assert.equal(ricordo.get(AIUTO), null);
  assert.equal(ricordo.get('desco.nome'), 'Bruno');
  ricordo.set('desco.nome', null);
});

test('il pulsante «Rivedi i suggerimenti» usa rivediAiuti() e nessun altro prefisso', () => {
  const main = sorgenti.find(([f]) => f === 'main.js')[1];
  const caso = main.split('\n').find((l) => l.includes("case 'rivedi-aiuti'"));
  assert.ok(caso, 'il caso rivedi-aiuti in main.js');
  assert.match(caso, /rivediAiuti\(\)/);
  assert.doesNotMatch(caso, /azzera\(/);
  assert.doesNotMatch(main, /desco\.guida/);
});

test('la conferma dice che cosa torna: la mano che mostra come trascinare le carte e l\'avviso dei conti, non «i suggerimenti»', () => {
  const menu = sorgenti.find(([f]) => f === 'menu.js')[1];
  // il testo della nota, senza l'icona della spunta che lo accompagna (14 §1: l'icona accanto alla parola)
  const nota = /data-k="aiuti-ok"[^>]*>([\s\S]*?)<\/p>/.exec(menu)?.[1].replace(/\$\{[^}]*\}/g, '').replace(/<[^>]*>/g, '').trim();
  assert.ok(nota, 'la nota dopo il pulsante (menu.js)');
  const letti = new Set(tutti.filter((u) => u.uso === 'legge' && aiuto(u.k)).map((u) => u.k));
  assert.deepEqual([...letti].sort(), [AIUTO, 'desco.aiuto.posti'].sort(), 'due aiuti con un ricordo: se ne arriva un altro, la conferma va riscritta');
  assert.match(nota, /trascinano le carte/);
  assert.match(nota, /punteggi degli altri/);
  assert.doesNotMatch(nota, /suggerimenti/);
});
