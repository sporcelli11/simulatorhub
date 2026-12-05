// «Rivedi i suggerimenti» (Come funziona) azzera i ricordi degli aiuti che il codice scrive davvero
// (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §5.2): prima azzerava tavolata.guida.*, che nessuno scrive.
// Che la mano disegnata torni nella stessa pagina, senza ricaricare, lo prova tools/e2e/hub-tavolo.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { AIUTI, rivediAiuti, ricordo } from '../../apps/hub/src/store.js';
import { AIUTO } from '../../apps/hub/src/gesti.js';

const SRC = new URL('../../apps/hub/src/', import.meta.url);
const sorgenti = readdirSync(SRC).filter((f) => f.endsWith('.js')).map((f) => [f, readFileSync(new URL(f, SRC), 'utf8')]);
const aiuto = (k) => AIUTI.some((p) => k.startsWith(p));
// i ricordi che non sono aiuti: «Rivedi i suggerimenti» non li tocca
const NON_AIUTI = ['tavolata.chiave', 'tavolata.nome', 'tavolata.seduto.', 'tavolata.mazzo', 'tavolata.indici', 'tavolata.conferma',
  'tavolata.modo', 'tavolata.tavoli', 'tavolata.computer.', 'tavolata.leghe', 'tavolata.tv.'];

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

test('i ricordi degli aiuti: la mano disegnata e gli aiuti della prima partita, niente tavolata.guida', () => {
  assert.equal(AIUTO, 'tavolata.aiuto.trascina');
  assert.ok(aiuto(AIUTO), 'la mano disegnata (gesti.js)');
  assert.ok(aiuto('tavolata.intro') && aiuto('tavolata.giocato.briscola'), 'gli aiuti che si spengono dopo la prima partita (main.js)');
  assert.ok(!AIUTI.some((p) => p.startsWith('tavolata.guida')), 'tavolata.guida.* non lo scrive nessuno');
});

test('ogni prefisso azzerato corrisponde a una chiave che il codice scrive', () => {
  for (const p of AIUTI){
    const chi = sorgenti.filter(([f, t]) => f !== 'store.js' && new RegExp(`['\`]${p.replace(/\./g, '\\.')}`).test(t)).map(([f]) => f);
    assert.ok(chi.length, `${p}: nessun file di apps/hub/src lo scrive`);
  }
});

test('ogni ricordo tavolata.* del codice è un aiuto o una scelta da tenere (una chiave nuova va classificata)', () => {
  const chiavi = new Set();
  for (const [f, t] of sorgenti){
    if (f === 'store.js') continue;
    for (const m of t.matchAll(/['`](tavolata\.[a-z]+\.?)/g)) chiavi.add(m[1]);
  }
  assert.ok(chiavi.size >= 10, [...chiavi].join(', '));
  for (const k of chiavi) assert.ok(aiuto(k) !== NON_AIUTI.some((p) => k.startsWith(p) || p.startsWith(k)), `${k}: aiuto o no?`);
});

test('«Rivedi i suggerimenti» toglie gli aiuti visti e lascia nome, posto, mazzo, tavoli, leghe e scelte', () => {
  const prima = globalThis.localStorage;
  globalThis.localStorage = finto();
  try {
    const aiutiVisti = [AIUTO, 'tavolata.intro', 'tavolata.giocato.briscola', 'tavolata.giocato.scopa'];
    const resta = { 'tavolata.chiave': 'k1', 'tavolata.nome': 'Anna', 'tavolata.seduto.ABCDE': '1', 'tavolata.mazzo': 'napoletane',
      'tavolata.indici': 'si', 'tavolata.conferma': 'due', 'tavolata.modo': 'tv', 'tavolata.tavoli': '[]',
      'tavolata.computer.briscola': '{}', 'tavolata.leghe': '[]' };
    for (const k of aiutiVisti) ricordo.set(k, '1');
    for (const [k, v] of Object.entries(resta)) ricordo.set(k, v);
    rivediAiuti();
    for (const k of aiutiVisti) assert.equal(ricordo.get(k), null, `${k} azzerato`);
    for (const [k, v] of Object.entries(resta)) assert.equal(ricordo.get(k), v, `${k} resta`);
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
