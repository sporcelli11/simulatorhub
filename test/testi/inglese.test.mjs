// Desco in inglese (docs/gaming-hub/inglese.md): ogni testo italiano ha il suo inglese, la copia si genera senza errori,
// e ciò che la pagina inglese traduce da sé (le frasi del tavolo) lo dice come si deve.
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { genera, dizionario, RADICE } from '../../tools/testi/inglese.mjs';
import { traduttore } from '../../apps/hub/src/parole-tavolo.js';
import { COPPIE, CASA, casaDi, nellAltraLingua, percorsoGioco, rimandoGioco } from '../../games/indirizzi.js';
import { CATALOG } from '../../games/catalog.js';

let r, dove, en;
before(async () => {
  dove = mkdtempSync(path.join(tmpdir(), 'desco-en-'));
  rmSync(dove, { recursive: true });
  r = await genera(dove);
  en = (f) => import(path.join(dove, f));
  process.on('exit', () => rmSync(dove, { recursive: true, force: true }));
});

test('nessun testo italiano senza inglese, nessuna toppa che non combacia più', () => {
  assert.deepEqual(r.mancanti.map((m) => `${m.file}:${m.riga} ${m.testo}`), [], 'aggiungi l’inglese in testi/inglese/*.json');
  assert.deepEqual(r.errori, [], 'il sorgente è cambiato: aggiorna testi/inglese/codice.txt');
});

test('l’inglese tiene gli stessi pezzi che cambiano ({1}, {2}…) e nessuna frase è vuota', () => {
  const pezzi = (s) => [...new Set(s.match(/\{\d+\}/g) || [])].sort().join('');
  for (const [it, e] of dizionario().d){
    assert.ok(typeof e === 'string' && (e.trim() || !it.trim()), it);
    for (const p of pezzi(e).match(/\{\d+\}/g) || []) assert.ok(it.includes(p), `«${e}» usa ${p}, che in italiano non c’è`);
  }
});

test('l’italiano non cambia: la copia inglese sta da un’altra parte e i sorgenti restano com’erano', () => {
  assert.match(readFileSync(path.join(RADICE, 'games/indirizzi.js'), 'utf8'), /export const LINGUA = 'it';/);
  assert.match(readFileSync(path.join(dove, 'games/indirizzi.js'), 'utf8'), /export const LINGUA = 'en';/);
  assert.equal(CASA, '/'); assert.equal(casaDi('en'), '/en/');
});

test('le pagine: ogni gioco ha due indirizzi, uno per lingua, e dall’uno si va all’altro e ritorno', async () => {
  for (const g of CATALOG){
    const [it, e] = [percorsoGioco(g.id, 'it'), percorsoGioco(g.id, 'en')];
    assert.match(e, /^\/en\/[a-z0-9-]+$/); assert.notEqual(it, e);
    assert.equal(nellAltraLingua(it, 'en'), e); assert.equal(nellAltraLingua(e, 'it'), it);
  }
  assert.equal(new Set(COPPIE.map((c) => c[1])).size, COPPIE.length, 'due pagine con lo stesso indirizzo inglese');
  assert.equal(rimandoGioco('/en/scacchi'), '/en/chess'); assert.equal(rimandoGioco('/en'), '/en/');
  const i = await en('games/indirizzi.js');
  assert.equal(i.CASA, '/en/'); assert.equal(i.percorsoGioco('scacchi'), '/en/chess');
});

test('gli identificatori non si traducono: catalogo, regole e opzioni sono gli stessi del tavolo', async () => {
  const [{ CATALOG: ce }, { GAMES: ge }, { GAMES: gi }] = [await en('games/catalog.js'), await en('games/index.js'), await import('../../games/index.js')];
  assert.deepEqual(ce.map((g) => g.id), CATALOG.map((g) => g.id));
  for (const id of Object.keys(gi)){
    const o = (x) => Object.fromEntries(Object.entries(x[id].rules.options || {}).map(([k, v]) => [k, [v.values, v.default]]));
    assert.deepEqual(o(ge), o(gi), id);
    const reg = (x) => Object.entries(x[id].rules.regolamenti || {}).map(([k, v]) => [k, v.id, v.options]);
    assert.deepEqual(reg(ge), reg(gi), id);
  }
});

test('i giochi in inglese giocano allo stesso modo: stesso mazzo, stesse mosse, stessi conti', async () => {
  const [{ GAMES: ge }, { GAMES: gi }, me, mi] = [await en('games/index.js'), await import('../../games/index.js'), await en('packages/engine/src/match.js'), await import('../../packages/engine/src/match.js')];
  // le frasi cambiano lingua, tutto il resto no: si confronta la vista senza i testi con uno spazio o una maiuscola
  const PAROLE = new Set(['testo', 'categoria', 'indovinate', 'ultimo', 'domanda', 'risposte', 'vincolo']);
  const senzaTesti = (x) => JSON.stringify(x, (k, v) => (typeof v === 'string' && /[ A-ZÀ-Ü’“«]/.test(v) && !/^[A-Z]{1,2}\d{1,2}(#\d)?$/.test(v) || PAROLE.has(k) ? '…' : v));
  for (const id of Object.keys(gi)){
    const n = gi[id].rules.players.allowed?.[0] ?? Math.max(2, gi[id].rules.players.min), dati = { seats: n, seed: '0123456789abcdef0123456789abcdef' };
    const [a, b] = [mi.createMatch(gi[id].rules, dati), me.createMatch(ge[id].rules, dati)];
    for (let k = 0; k < 60 && !a.status().over; k++){
      const posto = Array.from({ length: n }, (_, i) => i).find((i) => a.legal(i).length);
      if (posto == null) break;
      const mosse = a.legal(posto);
      assert.deepEqual(b.legal(posto), mosse, `${id}: mosse diverse alla ${k}`);
      a.act(posto, mosse[(k * 7) % mosse.length]); b.act(posto, mosse[(k * 7) % mosse.length]);
      assert.equal(senzaTesti(b.view(posto)), senzaTesti(a.view(posto)), `${id}: vista diversa alla mossa ${k}`);
    }
  }
});

test('l’Inizio inglese si disegna intero: niente «undefined» al posto di un disegno', async () => {
  const [a, b, c] = [await en('apps/hub/src/racconto.js'), await en('apps/hub/src/locandine.js'), await en('apps/hub/src/locandine-classiche.js')];
  const html = a.percheHTML() + CATALOG.map((g) => { try { return b.locandina(g.id); } catch { return ''; } }).join('') + Object.values(c.CLASSICHE || c.LOCANDINE || {}).map((f) => (typeof f === 'function' ? f() : '')).join('');
  assert.doesNotMatch(html, /undefined|NaN|\[object/);
});

test('le frasi del tavolo: errori, carte e motivi arrivano in italiano e si leggono in inglese', () => {
  const t = traduttore(r.server);
  assert.equal(t('Non è il tuo turno.'), 'It isn’t your turn.');
  assert.equal(t('sette di denari'), 'seven of coins');
  assert.equal(t('asso di bastoni'), 'ace of batons');
  assert.equal(t('Anna'), 'Anna'); assert.equal(t(''), ''); assert.equal(t(null), null);
  const conPezzi = r.server.find(([it]) => /^[A-Z][^{]{8,}\{1\}[^{]*$/.test(it));
  assert.ok(conPezzi);
  assert.equal(t(conPezzi[0].replace('{1}', '12')), conPezzi[1].replace('{1}', '12'));
});

test('la notazione degli scacchi e i numeri della Tombola sono quelli inglesi', async () => {
  const { inLettere } = await en('games/tombola/smorfie.js');
  assert.deepEqual([1, 13, 20, 21, 88, 90].map(inLettere), ['One', 'Thirteen', 'Twenty', 'Twenty-one', 'Eighty-eight', 'Ninety']);
  const src = readFileSync(path.join(dove, 'games/scacchi/ui.js'), 'utf8');
  const f = vm.runInNewContext(`(${/const inNotazione = ([^;]+);/.exec(src)[1]})`);
  assert.deepEqual(['Cf3', 'Axc4', 'Txd1', 'Dh5', 'Re2', 'e4', 'e8=D', 'exd8=C', '0-0'].map(f), ['Nf3', 'Bxc4', 'Rxd1', 'Qh5', 'Ke2', 'e4', 'e8=Q', 'exd8=N', '0-0']);
});

// ---------- presto.js: quale lingua si apre ----------
const PRESTO = readFileSync(path.join(RADICE, 'apps/public/presto.js'), 'utf8');
/** Apre una pagina: → l'indirizzo a cui manda, o null se resta lì. */
function apre({ lang = 'it', scelta = null, lingue = ['it-IT', 'it'], pathname = '/', search = '', hash = '' }){
  let via = null;
  const altra = lang === 'en' ? 'it' : 'en', w = {
    location: { pathname, search, hash, replace: (u) => { via = u; } }, navigator: { languages: lingue, language: lingue[0] }, Date, JSON,
    localStorage: { getItem: (k) => (k === 'desco.lingua' ? scelta : null) }, performance: {},
    document: { documentElement: { lang }, querySelector: (q) => (q === `link[hreflang="${altra}"]` ? { getAttribute: () => `https://desco.games${nellAltraLingua(pathname, altra)}` } : null) } };
  w.window = w;
  vm.runInNewContext(PRESTO, w);
  return via;
}
test('presto.js: chi arriva su una pagina la vede nella sua lingua solo se l’ha scelta', () => {
  assert.equal(apre({ lingue: ['en-GB'] }), null, 'l’Inizio italiano resta italiano per tutti (e per i motori di ricerca)');
  assert.equal(apre({ scelta: 'en', pathname: '/scacchi' }), '/en/chess');
  assert.equal(apre({ lang: 'en', scelta: 'it', pathname: '/en/chess', search: '?a=1' }), '/scacchi?a=1');
  assert.equal(apre({ scelta: 'it', lingue: ['en-GB'], hash: '#/t/ABCDE' }), null);
});
test('presto.js: l’invito a un tavolo si apre in inglese se il telefono non parla italiano, e mai sulla TV', () => {
  assert.equal(apre({ lingue: ['en-GB', 'fr'], hash: '#/t/ABCDE' }), '/en/#/t/ABCDE');
  assert.equal(apre({ lingue: ['en-GB', 'it'], hash: '#/t/ABCDE' }), null);
  assert.equal(apre({ lang: 'en', pathname: '/en/', hash: '#/t/ABCDE' }), '/#/t/ABCDE');
  assert.equal(apre({ lingue: ['en-GB'], hash: '#/tv/ABCDE' }), null);
  assert.equal(apre({ scelta: 'en', search: '?ricevitore=1' }), null);
});
