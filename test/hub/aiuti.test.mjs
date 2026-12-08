// «Rivedi i suggerimenti» (Come funziona) azzera i ricordi che gli aiuti leggono davvero
// (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §5.2): prima azzerava tavolata.guida.*, che nessuno scrive.
// Oggi l'unico aiuto con un ricordo è la mano disegnata (gesti.js, tavolata.aiuto.trascina).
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
// (tavolata.silenzioso: «Silenzioso» nel menu «⋯», niente vibrazione quando tocca a te; store.js, turno.js)
const NON_AIUTI = ['tavolata.chiave', 'tavolata.nome', 'tavolata.seduto.', 'tavolata.mazzo', 'tavolata.indici', 'tavolata.conferma',
  'tavolata.silenzioso', 'tavolata.modo', 'tavolata.contro.', 'tavolata.tavoli', 'tavolata.computer.', 'tavolata.leghe', 'tavolata.tv.',
  'tavolata.sigillo', 'tavolata.animale', 'tavolata.colore', 'tavolata.cammino', 'tavolata.reazioni'];
// scritti e letti da nessuno: main.js li scrive alla fine della prima partita, per gli aiuti della prima partita che
// oggi non ci sono (01-voce-degli-utenti.md P15). Non sono aiuti, quindi il pulsante non li tocca; se un aiuto torna a
// leggerli, la prova qui sotto fallisce e la chiave va spostata sotto tavolata.aiuto.
const SOLO_SCRITTI = ['tavolata.intro', 'tavolata.giocato.'];

/** La chiave (o il suo prefisso, fino a ${) che un argomento nomina: una stringa o una costante del file. */
function chiaveDi(arg, costanti){
  const a = arg.trim();
  const m = /^(['`])(tavolata\.[^'`$]*)/.exec(a);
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
  const costanti = new Map([...testo.matchAll(/const\s+([A-Z_]+)\s*=\s*['`](tavolata\.[^'`$]*)['`]/g)].map((m) => [m[1], m[2]]));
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

test('il pulsante azzera la mano disegnata; i ricordi della prima partita e tavolata.guida no', () => {
  assert.equal(AIUTO, 'tavolata.aiuto.trascina');
  assert.ok(aiuto(AIUTO), 'la mano disegnata (gesti.js)');
  for (const k of ['tavolata.intro', 'tavolata.giocato.briscola']) assert.ok(!aiuto(k), `${k}: nessun aiuto lo legge`);
  assert.ok(!AIUTI.some((p) => p.startsWith('tavolata.guida')), 'tavolata.guida.* non lo scrive nessuno');
});

test('«Silenzioso» è una scelta da tenere: la sua chiave sta in NON_AIUTI e non sotto un prefisso degli aiuti', () => {
  const store = readFileSync(new URL('store.js', SRC), 'utf8');
  const chiavi = [...store.matchAll(/ricordo\.(?:get|set)\('(tavolata\.silenzioso)'/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(chiavi)], ['tavolata.silenzioso'], 'store.js la legge e la scrive');
  assert.ok(NON_AIUTI.includes('tavolata.silenzioso'));
  assert.ok(!aiuto('tavolata.silenzioso'), '«Rivedi i suggerimenti» non la tocca');
  assert.match(store, /tavolata\.silenzioso \('1'/, 'è nell\'elenco delle chiavi in testa a store.js');
});

test('il lettore delle prove trova scritture, letture e contatori', () => {
  const u = usi("export const A = 'tavolata.aiuto.x';\nif (ricordo.get(A)) ricordo.set(A, '1');\n"
    + "ricordo.set(`tavolata.n.${id}`, Number(ricordo.get(`tavolata.n.${id}`)) + 1);\nricordo.json('tavolata.t', []);");
  assert.deepEqual(u, [{ k: 'tavolata.aiuto.x', uso: 'scrive' }, { k: 'tavolata.aiuto.x', uso: 'legge' },
    { k: 'tavolata.n.', uso: 'scrive' }, { k: 'tavolata.n.', uso: 'contatore' }, { k: 'tavolata.t', uso: 'legge' }]);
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

test('i ricordi della prima partita restano solo scritti: se un aiuto li legge, vanno sotto tavolata.aiuto.', () => {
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

test('ogni ricordo tavolata.* del codice è un aiuto, una scelta da tenere o un ricordo solo scritto', () => {
  const chiavi = new Set();
  for (const [f, t] of sorgenti){
    if (f === 'store.js') continue;
    for (const m of t.matchAll(/['`](tavolata\.[a-z]+\.?)/g)) chiavi.add(m[1]);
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
    const aiutiVisti = [AIUTO, 'tavolata.aiuto.altro'];
    const resta = { 'tavolata.chiave': 'k1', 'tavolata.nome': 'Anna', 'tavolata.seduto.ABCDE': '1', 'tavolata.mazzo': 'napoletane',
      'tavolata.indici': 'si', 'tavolata.conferma': 'due', 'tavolata.silenzioso': '1', 'tavolata.modo': 'tv', 'tavolata.tavoli': '[]',
      'tavolata.computer.briscola': '{}', 'tavolata.leghe': '[]', 'tavolata.intro': '1', 'tavolata.giocato.briscola': '2' };
    for (const k of aiutiVisti) ricordo.set(k, '1');
    for (const [k, v] of Object.entries(resta)) ricordo.set(k, v);
    rivediAiuti();
    for (const k of aiutiVisti) assert.equal(ricordo.get(k), null, `${k} azzerato`);
    for (const [k, v] of Object.entries(resta)) assert.equal(ricordo.get(k), v, `${k} resta`);
    for (const k of Object.keys(resta)) ricordo.set(k, null);
  } finally { globalThis.localStorage = prima; }
  // senza localStorage (navigazione privata) i ricordi stanno in memoria: si azzerano lo stesso
  ricordo.set(AIUTO, '1'); ricordo.set('tavolata.nome', 'Bruno');
  rivediAiuti();
  assert.equal(ricordo.get(AIUTO), null);
  assert.equal(ricordo.get('tavolata.nome'), 'Bruno');
  ricordo.set('tavolata.nome', null);
});

test('il pulsante «Rivedi i suggerimenti» usa rivediAiuti() e nessun altro prefisso', () => {
  const main = sorgenti.find(([f]) => f === 'main.js')[1];
  const caso = main.split('\n').find((l) => l.includes("case 'rivedi-aiuti'"));
  assert.ok(caso, 'il caso rivedi-aiuti in main.js');
  assert.match(caso, /rivediAiuti\(\)/);
  assert.doesNotMatch(caso, /azzera\(/);
  assert.doesNotMatch(main, /tavolata\.guida/);
});

test('la conferma dice che cosa torna: la mano che mostra come trascinare le carte, non «i suggerimenti»', () => {
  const menu = sorgenti.find(([f]) => f === 'menu.js')[1];
  // il testo della nota, senza l'icona della spunta che lo accompagna (14 §1: l'icona accanto alla parola)
  const nota = /data-k="aiuti-ok"[^>]*>([\s\S]*?)<\/p>/.exec(menu)?.[1].replace(/\$\{[^}]*\}/g, '').replace(/<[^>]*>/g, '').trim();
  assert.ok(nota, 'la nota dopo il pulsante (menu.js)');
  const letti = new Set(tutti.filter((u) => u.uso === 'legge' && aiuto(u.k)).map((u) => u.k));
  assert.deepEqual([...letti], [AIUTO], 'un solo aiuto con un ricordo: se ne arriva un altro, la conferma va riscritta');
  assert.match(nota, /mano/);
  assert.match(nota, /trascinare/);
  assert.doesNotMatch(nota, /suggerimenti/);
});
